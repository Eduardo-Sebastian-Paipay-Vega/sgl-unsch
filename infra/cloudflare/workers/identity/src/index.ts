import { EnvironmentType, UserRole } from '@sgl-unsch/contracts';
import {
  authorizeRequest,
  DomainWorkerError,
  handleWorkerError,
  okJson,
  problemJson,
  type SessionDoNamespaceLike
} from '../../../shared/http-kernel';
import { withHyperdriveTenantTx, type HyperdriveBinding, type SqlPoolLike } from '../../../shared/hyperdrive-db';
import { getOrLoadCatalog, invalidateCatalog, type KvNamespaceLike } from '../../../shared/kv-catalog-cache';

export interface IdentityWorkerEnv {
  DEFAULT_TENANT_ID: string;
  ALLOWED_JIT_DOMAIN?: string;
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

export default {
  async fetch(request: Request, env: IdentityWorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const correlationId = request.headers.get('x-correlation-id') ?? crypto.randomUUID();

    try {
      // 1. Auto-registro JIT @unsch.edu.pe (P-03)
      if (request.method === 'POST' && url.pathname === '/api/v1/auth/jit') {
        const body = (await request.json().catch(() => null)) as {
          email?: string;
          nombreCompleto?: string;
          rolSolicitado?: UserRole;
        } | null;
        const email = body?.email?.trim().toLowerCase() ?? '';
        const domain = (env.ALLOWED_JIT_DOMAIN ?? 'unsch.edu.pe').toLowerCase();
        if (!email.endsWith(`@${domain}`)) {
          throw new DomainWorkerError(403, 'JIT_DOMAIN_NOT_ALLOWED', `Solo se admite correo @${domain}`);
        }
        if (body?.rolSolicitado !== UserRole.DOCENTE && body?.rolSolicitado !== UserRole.ESTUDIANTE) {
          throw new DomainWorkerError(400, 'INVALID_JIT_ROLE', 'Solo se permite auto-registro DOCENTE o ESTUDIANTE');
        }
        return okJson({ email, rol: body.rolSolicitado, provisioned: true, verificationRequired: true });
      }

      // 2. Perfil y cierre de sesión (6 roles)
      if (request.method === 'GET' && url.pathname === '/api/v1/auth/me') {
        const actor = await authorizeRequest(request, env, {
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
      }

      // 3. Catálogos organizacionales cacheados en KV (IMP-18, TTL <= 60s)
      if (request.method === 'GET' && url.pathname === '/api/v1/laboratorios') {
        const actor = await authorizeRequest(request, env, {
          roles: [
            UserRole.ADMIN,
            UserRole.RESPONSABLE_FACULTAD,
            UserRole.RESPONSABLE_LAB,
            UserRole.TECNICO,
            UserRole.DOCENTE,
            UserRole.ESTUDIANTE
          ]
        });
        const result = await getOrLoadCatalog(env.CONFIG_KV, actor.tenantId, 'laboratorios', async () => {
          if (!env.POOL) return [];
          return withHyperdriveTenantTx(env.POOL, actor.tenantId, async (client) => {
            const rows = await client.query(
              'SELECT id, escuela_id, codigo_sala, nombre_lab, pabellon, tipo_ambiente, capacidad_puestos, esta_activo FROM laboratorios ORDER BY codigo_sala ASC'
            );
            return rows.rows;
          });
        });
        return okJson(result.data, 200, { 'X-Cache-Source': result.source });
      }

      // 4. Alta de laboratorio / depósito con invalidación de caché KV (RN-ORG-09)
      if (request.method === 'POST' && url.pathname === '/api/v1/laboratorios') {
        const actor = await authorizeRequest(request, env, { roles: [UserRole.ADMIN] });
        const body = (await request.json().catch(() => null)) as {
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

        if (!env.POOL) {
          return okJson({ codigoSala: body.codigoSala.trim().toUpperCase(), tipoAmbiente: tipo, capacidadPuestos: capacidad }, 201);
        }

        const created = await withHyperdriveTenantTx(env.POOL, actor.tenantId, async (client) => {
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

        await invalidateCatalog(env.CONFIG_KV, actor.tenantId, 'laboratorios');
        return okJson(created, 201);
      }

      return problemJson(404, 'NOT_FOUND', 'Ruta no encontrada en identity-worker', url.pathname, correlationId, {
        'X-Strangler-Unhandled': '1'
      });
    } catch (err) {
      return handleWorkerError(err, url.pathname, correlationId);
    }
  }
};
