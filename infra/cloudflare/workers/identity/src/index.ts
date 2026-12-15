import {
  EnvironmentType,
  UserAccountStatus,
  UserRole,
  type LaboratoryDto,
  type UserProfileDto
} from '@sgl-unsch/contracts';
import { createDomainWorker } from '../../../shared/domain-worker';
import {
  authorizeRequest,
  DomainWorkerError,
  okJson,
  type SessionDoNamespaceLike
} from '../../../shared/http-kernel';
import {
  resolveHyperdrivePool,
  withHyperdriveTenantTx,
  type HyperdriveBinding,
  type SqlPoolLike
} from '../../../shared/hyperdrive-db';
import {
  getOrLoadCatalog,
  invalidateCatalog,
  type KvNamespaceLike
} from '../../../shared/kv-catalog-cache';

export interface IdentityWorkerEnv {
  DEFAULT_TENANT_ID: string;
  ALLOWED_JIT_DOMAIN?: string;
  APP_VERSION?: string;
  HYPERDRIVE?: HyperdriveBinding;
  POOL?: SqlPoolLike;
  CONFIG_KV?: KvNamespaceLike;
  SESSION_DO: SessionDoNamespaceLike;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const LAB_CATALOG_CACHE_KEY = 'laboratorios:v2';

function toIsoString(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string' && value.length > 0) return value;
  return new Date(0).toISOString();
}

export function mapLaboratoryRow(row: Record<string, unknown>): LaboratoryDto {
  return {
    id: String(row.id ?? ''),
    escuelaId: String(row.escuela_id ?? ''),
    codigoSala: String(row.codigo_sala ?? ''),
    nombreLab: String(row.nombre_lab ?? ''),
    pabellon: String(row.pabellon ?? ''),
    piso: String(row.piso ?? ''),
    tipoAmbiente: String(row.tipo_ambiente ?? EnvironmentType.LABORATORIO) as EnvironmentType,
    capacidadPuestos: Number(row.capacidad_puestos ?? 0),
    esMultidisciplinario: Boolean(row.es_multidisciplinario ?? false),
    tipoLaboratorio:
      row.tipo_laboratorio !== null && row.tipo_laboratorio !== undefined
        ? String(row.tipo_laboratorio)
        : null,
    estaActivo: row.esta_activo === undefined ? true : Boolean(row.esta_activo),
    version: Number(row.version ?? 1),
    creadoEn: toIsoString(row.creado_en),
    actualizadoEn: toIsoString(row.actualizado_en ?? row.creado_en)
  };
}

export function resolveEffectiveLabCapacity(tipoAmbiente: EnvironmentType, capacidadPuestos: number): number {
  return tipoAmbiente === EnvironmentType.DEPOSITO ? 0 : capacidadPuestos;
}

export function assertValidRolesAndScopes(
  roles: UserRole[],
  ambitos: { facultadId?: string; laboratorioId?: string }[]
): void {
  if (roles.length === 0) {
    throw new DomainWorkerError(422, 'ROLE_REQUIRED', 'Debe asignar al menos un rol canónico (RN-SEG-24)');
  }
  const hasFacultadRole = roles.includes(UserRole.RESPONSABLE_FACULTAD);
  const hasLabRole = roles.includes(UserRole.RESPONSABLE_LAB) || roles.includes(UserRole.TECNICO);
  const onlyAdmin = roles.length === 1 && roles[0] === UserRole.ADMIN;

  if (!onlyAdmin) {
    if (hasFacultadRole && !ambitos.some((a) => Boolean(a.facultadId))) {
      throw new DomainWorkerError(422, 'SCOPE_FACULTY_REQUIRED', 'RESPONSABLE_FACULTAD requiere al menos una facultad');
    }
    if (hasLabRole && !ambitos.some((a) => Boolean(a.laboratorioId))) {
      throw new DomainWorkerError(422, 'SCOPE_LAB_REQUIRED', 'RESPONSABLE_LAB y TECNICO requieren al menos un laboratorio');
    }
  }
}

export default createDomainWorker<IdentityWorkerEnv>({
  name: 'identity',
  routes(app) {
    // 1. Perfil de sesión activa (6 roles, contrato UserProfileDto)
    app.get('/api/v1/auth/me', async (c) => {
      const actor = await authorizeRequest(c.req.raw, c.env, {
        roles: [
          UserRole.ADMIN,
          UserRole.RESPONSABLE_FACULTAD,
          UserRole.RESPONSABLE_LAB,
          UserRole.TECNICO,
          UserRole.DOCENTE,
          UserRole.ESTUDIANTE
        ]
      });

      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      let dbRow: Record<string, unknown> | undefined;
      if (pool) {
        dbRow = await withHyperdriveTenantTx(pool, actor.tenantId, async (client) => {
          const res = await client.query<Record<string, unknown>>(
            `SELECT id, email, nombre_completo, codigo_universitario, estado_cuenta, version, ultimo_acceso
             FROM usuarios WHERE id = $1`,
            [actor.id]
          );
          return res.rows[0];
        }).catch(() => undefined);
      }

      const estadoCuenta = String(dbRow?.estado_cuenta ?? UserAccountStatus.ACTIVO) as UserAccountStatus;
      const profile: UserProfileDto = {
        id: String(dbRow?.id ?? actor.id),
        email: String(dbRow?.email ?? actor.email),
        nombreCompleto: String(dbRow?.nombre_completo ?? actor.nombreCompleto ?? actor.email),
        dni: null,
        codigoUniversitario:
          dbRow?.codigo_universitario !== null && dbRow?.codigo_universitario !== undefined
            ? String(dbRow.codigo_universitario)
            : null,
        roles: actor.roles,
        scope: actor.scope,
        estadoCuenta,
        estaActivo: estadoCuenta === UserAccountStatus.ACTIVO,
        version: Number(dbRow?.version ?? 1),
        ultimoAcceso: dbRow?.ultimo_acceso ? toIsoString(dbRow.ultimo_acceso) : null
      };
      return okJson(profile);
    });

    // 2. Catálogos organizacionales cacheados en KV (IMP-18, TTL <= 60s)
    app.get('/api/v1/laboratorios', async (c) => {
      const actor = await authorizeRequest(c.req.raw, c.env, {
        roles: [
          UserRole.ADMIN,
          UserRole.RESPONSABLE_FACULTAD,
          UserRole.RESPONSABLE_LAB,
          UserRole.TECNICO,
          UserRole.DOCENTE,
          UserRole.ESTUDIANTE
        ]
      });
      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive no configurado');
      const result = await getOrLoadCatalog(c.env.CONFIG_KV, actor.tenantId, LAB_CATALOG_CACHE_KEY, async () => {
        return withHyperdriveTenantTx(pool, actor.tenantId, async (client) => {
          const rows = await client.query<Record<string, unknown>>(
            `SELECT id, escuela_id, codigo_sala, nombre_lab, pabellon, piso, tipo_ambiente,
                    capacidad_puestos, es_multidisciplinario, tipo_laboratorio, esta_activo,
                    version, creado_en, actualizado_en
             FROM laboratorios
             ORDER BY codigo_sala ASC`
          );
          return rows.rows.map(mapLaboratoryRow);
        });
      });

      const isAdmin = actor.roles.includes(UserRole.ADMIN);
      const data = isAdmin
        ? result.data
        : (() => {
            const allowed = new Set(actor.scope.laboratorioIds ?? []);
            return result.data.filter((lab) => allowed.has(lab.id));
          })();
      return okJson(data, 200, { 'X-Cache-Source': result.source });
    });

    // 3. Alta de laboratorio / depósito con invalidación de caché KV (RF-005, RN-ORG-09)
    app.post('/api/v1/laboratorios', async (c) => {
      const actor = await authorizeRequest(c.req.raw, c.env, { roles: [UserRole.ADMIN] });
      const body = (await c.req.raw.json().catch(() => null)) as {
        escuelaId?: unknown;
        codigoSala?: unknown;
        nombreLab?: unknown;
        pabellon?: unknown;
        piso?: unknown;
        tipoAmbiente?: unknown;
        capacidadPuestos?: unknown;
        esMultidisciplinario?: unknown;
        tipoLaboratorio?: unknown;
        estaActivo?: unknown;
      } | null;

      const escuelaId = typeof body?.escuelaId === 'string' ? body.escuelaId.trim() : '';
      const codigoSala = typeof body?.codigoSala === 'string' ? body.codigoSala.trim().toUpperCase() : '';
      const nombreLab = typeof body?.nombreLab === 'string' ? body.nombreLab.trim() : '';
      const pabellon = typeof body?.pabellon === 'string' ? body.pabellon.trim() : '';
      const piso = typeof body?.piso === 'string' ? body.piso.trim() : '';

      if (!UUID_RE.test(escuelaId)) {
        throw new DomainWorkerError(400, 'VALIDATION_ERROR', 'escuelaId debe ser un UUID válido');
      }
      if (codigoSala.length < 2 || codigoSala.length > 30) {
        throw new DomainWorkerError(400, 'VALIDATION_ERROR', 'codigoSala debe tener entre 2 y 30 caracteres');
      }
      if (nombreLab.length < 3 || nombreLab.length > 150) {
        throw new DomainWorkerError(400, 'VALIDATION_ERROR', 'nombreLab debe tener entre 3 y 150 caracteres');
      }
      if (pabellon.length === 0 || pabellon.length > 60) {
        throw new DomainWorkerError(400, 'VALIDATION_ERROR', 'pabellon es obligatorio (máximo 60 caracteres)');
      }
      if (piso.length > 20) {
        throw new DomainWorkerError(400, 'VALIDATION_ERROR', 'piso no puede superar 20 caracteres');
      }

      const rawTipo = body?.tipoAmbiente ?? EnvironmentType.LABORATORIO;
      if (rawTipo !== EnvironmentType.LABORATORIO && rawTipo !== EnvironmentType.DEPOSITO) {
        throw new DomainWorkerError(400, 'VALIDATION_ERROR', 'tipoAmbiente debe ser LABORATORIO o DEPOSITO');
      }
      const tipo = rawTipo as EnvironmentType;

      const rawCap =
        body?.capacidadPuestos === undefined || body?.capacidadPuestos === null
          ? tipo === EnvironmentType.DEPOSITO
            ? 0
            : 30
          : Number(body.capacidadPuestos);
      if (!Number.isInteger(rawCap) || rawCap < 0) {
        throw new DomainWorkerError(400, 'VALIDATION_ERROR', 'capacidadPuestos debe ser un entero mayor o igual a 0');
      }
      const capacidad = resolveEffectiveLabCapacity(tipo, rawCap);
      if (tipo === EnvironmentType.LABORATORIO && capacidad <= 0) {
        throw new DomainWorkerError(
          422,
          'INVALID_LAB_CAPACITY',
          'Un LABORATORIO requiere capacidadPuestos mayor a 0 (RN-ORG-06, RN-ORG-09)'
        );
      }

      const esMultidisciplinario = Boolean(body?.esMultidisciplinario ?? false);
      const estaActivo = body?.estaActivo === undefined ? true : Boolean(body.estaActivo);
      const tipoLaboratorio =
        typeof body?.tipoLaboratorio === 'string' && body.tipoLaboratorio.trim().length > 0
          ? body.tipoLaboratorio.trim().toUpperCase()
          : null;

      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive no configurado');

      const ip = c.req.header('cf-connecting-ip') ?? c.req.header('x-forwarded-for') ?? null;
      const userAgent = c.req.header('user-agent') ?? null;

      const created = await withHyperdriveTenantTx(pool, actor.tenantId, async (client) => {
        const schoolRes = await client.query<{ id: string }>('SELECT id FROM escuelas WHERE id = $1', [escuelaId]);
        if (!schoolRes.rows[0]) {
          throw new DomainWorkerError(404, 'SCHOOL_NOT_FOUND', 'Escuela no encontrada');
        }

        let row: Record<string, unknown> | undefined;
        try {
          const ins = await client.query<Record<string, unknown>>(
            `INSERT INTO laboratorios (
               tenant_id, escuela_id, codigo_sala, nombre_lab, pabellon, piso,
               tipo_ambiente, capacidad_puestos, es_multidisciplinario, tipo_laboratorio, esta_activo
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
             RETURNING *`,
            [
              actor.tenantId,
              escuelaId,
              codigoSala,
              nombreLab,
              pabellon,
              piso,
              tipo,
              capacidad,
              esMultidisciplinario,
              tipoLaboratorio,
              estaActivo
            ]
          );
          row = ins.rows[0];
        } catch (err) {
          const pgCode = (err as { code?: string }).code;
          if (pgCode === '23505') {
            throw new DomainWorkerError(409, 'DUPLICATE_LAB_CODE', `El código de sala ${codigoSala} ya está registrado`);
          }
          if (pgCode === '23503') {
            throw new DomainWorkerError(
              422,
              'FOREIGN_KEY_VIOLATION',
              'La escuela o el tipo de laboratorio especificado no existe'
            );
          }
          if (pgCode === '23514') {
            throw new DomainWorkerError(
              422,
              'DOMAIN_CONSTRAINT_VIOLATION',
              'Los datos del laboratorio incumplen una restricción de dominio'
            );
          }
          throw err;
        }

        const createdId = String(row?.id ?? '');
        await client.query(
          `INSERT INTO auditoria_eventos (
             tenant_id, usuario_id, accion, entidad, entidad_id, detalles, direccion_ip, agente_usuario, correlation_id
           )
           VALUES ($1, $2, 'CREATE_LABORATORY', 'LABORATORIO', $3, $4, $5, $6, $7)`,
          [
            actor.tenantId,
            actor.id,
            createdId,
            JSON.stringify({ codigoSala, tipoAmbiente: tipo }),
            ip,
            userAgent,
            actor.correlationId
          ]
        );
        await client.query(
          `INSERT INTO eventos_dominio (tenant_id, entidad, entidad_id, tipo_evento, estado_nuevo, usuario_id)
           VALUES ($1, 'LABORATORIO', $2, 'CREACION_AMBIENTE', $3, $4)`,
          [actor.tenantId, createdId, tipo, actor.id]
        );
        return mapLaboratoryRow(row ?? {});
      });

      await Promise.all([
        invalidateCatalog(c.env.CONFIG_KV, actor.tenantId, LAB_CATALOG_CACHE_KEY),
        invalidateCatalog(c.env.CONFIG_KV, actor.tenantId, 'laboratorios')
      ]);
      return okJson(created, 201);
    });
  }
});
