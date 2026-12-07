import { UserRole } from '@sgl-unsch/contracts';
import {
  authorizeRequest,
  DomainWorkerError,
  handleWorkerError,
  okJson,
  problemJson,
  type SessionDoNamespaceLike
} from '../../../shared/http-kernel';
import { withHyperdriveTenantTx, type HyperdriveBinding, type SqlPoolLike } from '../../../shared/hyperdrive-db';

export interface AcademicWorkerEnv {
  DEFAULT_TENANT_ID: string;
  HYPERDRIVE?: HyperdriveBinding;
  POOL?: SqlPoolLike;
  SESSION_DO: SessionDoNamespaceLike;
}

const MAX_OPEN_LAB_MINUTES = 120; // RN-STU-01

export default {
  async fetch(request: Request, env: AcademicWorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const correlationId = request.headers.get('x-correlation-id') ?? crypto.randomUUID();

    try {
      // 1. Consulta de puestos por laboratorio (RF-054)
      const seatsMatch = url.pathname.match(/^\/api\/v1\/academico\/laboratorios\/([^/]+)\/puestos$/);
      if (request.method === 'GET' && seatsMatch) {
        const labId = seatsMatch[1]!;
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.DOCENTE, UserRole.ESTUDIANTE],
          requireLabId: labId
        });
        if (!env.POOL) {
          throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        }
        const rows = await withHyperdriveTenantTx(env.POOL, actor.tenantId, async (client) => {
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
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.ESTUDIANTE]
        });
        const body = (await request.json().catch(() => null)) as {
          laboratorioId?: string;
          puestoId?: string;
          fecha?: string;
          horaInicio?: string;
          duracionMinutos?: number;
        } | null;
        if (!body?.laboratorioId || !body?.puestoId || !body?.fecha || !body?.horaInicio) {
          throw new DomainWorkerError(
            400,
            'VALIDATION_ERROR',
            'laboratorioId, puestoId, fecha y horaInicio son obligatorios'
          );
        }

        const duracion = Number(body.duracionMinutos ?? 60);
        if (!Number.isFinite(duracion) || duracion <= 0 || duracion > MAX_OPEN_LAB_MINUTES) {
          throw new DomainWorkerError(
            422,
            'MAX_DAILY_OPEN_LAB_EXCEEDED',
            `La reserva Open Lab no puede superar ${MAX_OPEN_LAB_MINUTES} minutos (RN-STU-01)`
          );
        }

        if (!env.POOL) {
          throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        }

        const reservation = await withHyperdriveTenantTx(env.POOL, actor.tenantId, async (client) => {
          // RN-STU-02: prioridad absoluta a sesiones curriculares oficiales
          const conflict = await client.query<{ id: string }>(
            `SELECT id FROM sesiones_practica
             WHERE laboratorio_id = $1 AND estado = 'ABIERTA'
             LIMIT 1`,
            [body.laboratorioId]
          );
          if (conflict.rows.length > 0) {
            throw new DomainWorkerError(
              409,
              'CURRICULAR_SESSION_CONFLICT',
              'Existe una sesión curricular prioritaria en ese laboratorio y horario (RN-STU-02)'
            );
          }

          return {
            reservaId: crypto.randomUUID(),
            usuarioId: actor.id,
            laboratorioId: body.laboratorioId,
            puestoId: body.puestoId,
            fecha: body.fecha,
            horaInicio: body.horaInicio,
            duracionMinutos: duracion,
            estado: 'RESERVADA'
          };
        });

        return okJson(reservation, 201);
      }

      if (
        request.method === 'GET' &&
        ['/api/v1/academico/reservas', '/api/v1/investigacion/corridas-experimentales'].includes(url.pathname)
      ) {
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB]
        });
        if (!env.POOL) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        const sql =
          url.pathname === '/api/v1/academico/reservas'
            ? 'SELECT * FROM reservas_laboratorio ORDER BY fecha_inicio ASC LIMIT 100'
            : 'SELECT * FROM corridas_experimentales ORDER BY ejecutado_en DESC LIMIT 100';
        const rows = await withHyperdriveTenantTx(env.POOL, actor.tenantId, (c) => c.query(sql).then((r) => r.rows));
        return okJson(rows);
      }

      if (request.method === 'GET' && url.pathname === '/api/v1/estudiantes/open-lab/disponibilidad') {
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ESTUDIANTE, UserRole.DOCENTE, UserRole.ADMIN]
        });
        if (!env.POOL) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        const labId = url.searchParams.get('laboratorioId');
        const puestosDisponibles = await withHyperdriveTenantTx(env.POOL, actor.tenantId, (c) =>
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
