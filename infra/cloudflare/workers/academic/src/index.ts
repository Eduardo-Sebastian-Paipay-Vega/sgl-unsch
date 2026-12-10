import { UserRole } from '@sgl-unsch/contracts';
import {
  authorizeRequest,
  DomainWorkerError,
  handleWorkerError,
  okJson,
  problemJson,
  type SessionDoNamespaceLike
} from '../../../shared/http-kernel';
import { resolveHyperdrivePool, withHyperdriveTenantTx, type HyperdriveBinding, type SqlPoolLike } from '../../../shared/hyperdrive-db';

export interface AcademicWorkerEnv {
  DEFAULT_TENANT_ID: string;
  HYPERDRIVE?: HyperdriveBinding;
  POOL?: SqlPoolLike;
  SESSION_DO: SessionDoNamespaceLike;
}

export default {
  async fetch(request: Request, env: AcademicWorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const correlationId = request.headers.get('x-correlation-id') ?? crypto.randomUUID();
    const pool = resolveHyperdrivePool(env.HYPERDRIVE, env.POOL);

    try {
      // 1. Consulta de puestos por laboratorio (RF-054)
      const seatsMatch = url.pathname.match(/^\/api\/v1\/academico\/laboratorios\/([^/]+)\/puestos$/);
      if (request.method === 'GET' && seatsMatch) {
        const labId = seatsMatch[1]!;
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.DOCENTE, UserRole.ESTUDIANTE],
          requireLabId: labId
        });
        if (!pool) {
          throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        }
        const rows = await withHyperdriveTenantTx(pool, actor.tenantId, async (client) => {
          const res = await client.query(
            'SELECT id, codigo_puesto, etiqueta, coordenada_x_2d, coordenada_y_2d, condicion FROM puestos_trabajo WHERE laboratorio_id = $1 ORDER BY codigo_puesto ASC',
            [labId]
          );
          return res.rows;
        });
        return okJson(rows);
      }

      // 2. Reserva de estación en modalidad Open Lab (RF-083, RN-STU-01, RN-STU-02)
      if (
        request.method === 'POST' &&
        (url.pathname === '/api/v1/open-lab/reservas' || url.pathname === '/api/v1/estudiantes/open-lab/reservar')
      ) {
        return problemJson(404, 'NOT_IMPLEMENTED_HERE', 'La reserva Open Lab se atiende en NestJS durante la transición', url.pathname, correlationId, {
          'X-Strangler-Unhandled': '1'
        });
      }

      if (
        request.method === 'GET' &&
        ['/api/v1/academico/reservas', '/api/v1/investigacion/corridas-experimentales'].includes(url.pathname)
      ) {
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB]
        });
        if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        const sql =
          url.pathname === '/api/v1/academico/reservas'
            ? 'SELECT * FROM reservas_laboratorio ORDER BY fecha_inicio ASC LIMIT 100'
            : 'SELECT * FROM corridas_experimentales ORDER BY ejecutado_en DESC LIMIT 100';
        const rows = await withHyperdriveTenantTx(pool, actor.tenantId, (c) => c.query(sql).then((r) => r.rows));
        return okJson(rows);
      }

      if (request.method === 'GET' && url.pathname === '/api/v1/estudiantes/open-lab/disponibilidad') {
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ESTUDIANTE, UserRole.DOCENTE, UserRole.ADMIN]
        });
        if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        const labId = url.searchParams.get('laboratorioId');
        const puestosDisponibles = await withHyperdriveTenantTx(pool, actor.tenantId, (c) =>
          labId
            ? c
                .query(
                  "SELECT id, laboratorio_id, codigo_puesto, etiqueta, condicion FROM puestos_trabajo WHERE condicion = 'HABILITADO' AND laboratorio_id = $1",
                  [labId]
                )
                .then((r) => r.rows)
            : c
                .query("SELECT id, laboratorio_id, codigo_puesto, etiqueta, condicion FROM puestos_trabajo WHERE condicion = 'HABILITADO'")
                .then((r) => r.rows)
        );
        return okJson({ puestosDisponibles });
      }

      return problemJson(404, 'NOT_FOUND', 'Ruta no encontrada en academic-worker', url.pathname, correlationId, {
        'X-Strangler-Unhandled': '1'
      });
    } catch (err) {
      return handleWorkerError(err, url.pathname, correlationId);
    }
  }
};
