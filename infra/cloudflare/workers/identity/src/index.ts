import { EnvironmentType, UserRole } from '@sgl-unsch/contracts';
import { createDomainWorker } from '../../../shared/domain-worker';
import {
  authorizeRequest,
  DomainWorkerError,
  okJson,
  type SessionDoNamespaceLike
} from '../../../shared/http-kernel';
import { resolveHyperdrivePool, withHyperdriveTenantTx, type HyperdriveBinding, type SqlPoolLike } from '../../../shared/hyperdrive-db';
import { getOrLoadCatalog, invalidateCatalog, type KvNamespaceLike } from '../../../shared/kv-catalog-cache';

export interface IdentityWorkerEnv {
  DEFAULT_TENANT_ID: string;
  ALLOWED_JIT_DOMAIN?: string;
  APP_VERSION?: string;
  HYPERDRIVE?: HyperdriveBinding;
  POOL?: SqlPoolLike;
  CONFIG_KV?: KvNamespaceLike;
  SESSION_DO: SessionDoNamespaceLike;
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
    // 1. Perfil de sesión activa (6 roles)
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
      return okJson({
        id: actor.id,
        email: actor.email,
        roles: actor.roles,
        scope: actor.scope
      });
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
      const result = await getOrLoadCatalog(c.env.CONFIG_KV, actor.tenantId, 'laboratorios', async () => {
        return withHyperdriveTenantTx(pool, actor.tenantId, async (client) => {
          const rows = await client.query(
            'SELECT id, escuela_id, codigo_sala, nombre_lab, pabellon, tipo_ambiente, capacidad_puestos, esta_activo FROM laboratorios ORDER BY codigo_sala ASC'
          );
          return rows.rows;
        });
      });
      return okJson(result.data, 200, { 'X-Cache-Source': result.source });
    });

    // 3. Alta de laboratorio / depósito con invalidación de caché KV (RN-ORG-09)
    app.post('/api/v1/laboratorios', async (c) => {
      const actor = await authorizeRequest(c.req.raw, c.env, { roles: [UserRole.ADMIN] });
      const body = (await c.req.raw.json().catch(() => null)) as {
        escuelaId?: string;
        codigoSala?: string;
        nombreLab?: string;
        pabellon?: string;
        tipoAmbiente?: EnvironmentType;
        capacidadPuestos?: number;
      } | null;
      if (!body?.escuelaId || !body?.codigoSala || !body?.nombreLab) {
        throw new DomainWorkerError(400, 'VALIDATION_ERROR', 'escuelaId, codigoSala y nombreLab son obligatorios');
      }
      const tipo = body.tipoAmbiente ?? EnvironmentType.LABORATORIO;
      const capacidad = resolveEffectiveLabCapacity(tipo, Number(body.capacidadPuestos ?? 0));

      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive no configurado');

      const created = await withHyperdriveTenantTx(pool, actor.tenantId, async (client) => {
        const ins = await client.query(
          `INSERT INTO laboratorios (tenant_id, escuela_id, codigo_sala, nombre_lab, pabellon, tipo_ambiente, capacidad_puestos)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING *`,
          [
            actor.tenantId,
            body.escuelaId,
            body.codigoSala!.trim().toUpperCase(),
            body.nombreLab!.trim(),
            body.pabellon?.trim() ?? 'SIN_PABELLON',
            tipo,
            capacidad
          ]
        );
        await client.query(
          `INSERT INTO auditoria_eventos (tenant_id, usuario_id, accion, entidad, detalles)
           VALUES ($1, $2, 'CREATE_LABORATORIO', 'LABORATORIO', $3)`,
          [actor.tenantId, actor.id, JSON.stringify({ codigoSala: body.codigoSala, capacidad })]
        );
        return ins.rows[0];
      });

      await invalidateCatalog(c.env.CONFIG_KV, actor.tenantId, 'laboratorios');
      return okJson(created, 201);
    });
  }
});
