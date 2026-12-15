import { UserRole } from '@sgl-unsch/contracts';
import { createDomainWorker } from '../../../shared/domain-worker';
import {
  authorizeRequest,
  DomainWorkerError,
  okJson,
  type SessionDoNamespaceLike
} from '../../../shared/http-kernel';
import { resolveHyperdrivePool, withHyperdriveTenantTx, type HyperdriveBinding, type SqlPoolLike } from '../../../shared/hyperdrive-db';

export interface AcademicWorkerEnv {
  DEFAULT_TENANT_ID: string;
  APP_VERSION?: string;
  HYPERDRIVE?: HyperdriveBinding;
  POOL?: SqlPoolLike;
  SESSION_DO: SessionDoNamespaceLike;
}

export default createDomainWorker<AcademicWorkerEnv>({
  name: 'academic',
  routes(app) {
    // 1. Consulta de puestos por laboratorio (RF-054)
    app.get('/api/v1/academico/laboratorios/:id/puestos', async (c) => {
      const labId = c.req.param('id')!;
      const actor = await authorizeRequest(c.req.raw, c.env, {
        roles: [UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.DOCENTE, UserRole.ESTUDIANTE],
        requireLabId: labId
      });
      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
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
    });

    app.get('/api/v1/academico/reservas', async (c) => {
      const actor = await authorizeRequest(c.req.raw, c.env, {
        roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB]
      });
      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
      const rows = await withHyperdriveTenantTx(pool, actor.tenantId, (cl) =>
        cl.query('SELECT * FROM reservas_laboratorio ORDER BY fecha_inicio ASC LIMIT 100').then((r) => r.rows)
      );
      return okJson(rows);
    });

    app.get('/api/v1/investigacion/corridas-experimentales', async (c) => {
      const actor = await authorizeRequest(c.req.raw, c.env, {
        roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB]
      });
      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
      const rows = await withHyperdriveTenantTx(pool, actor.tenantId, (cl) =>
        cl.query('SELECT * FROM corridas_experimentales ORDER BY ejecutado_en DESC LIMIT 100').then((r) => r.rows)
      );
      return okJson(rows);
    });

    app.get('/api/v1/estudiantes/open-lab/disponibilidad', async (c) => {
      const actor = await authorizeRequest(c.req.raw, c.env, {
        roles: [UserRole.ESTUDIANTE, UserRole.DOCENTE, UserRole.ADMIN]
      });
      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
      const labId = c.req.query('laboratorioId');
      const puestosDisponibles = await withHyperdriveTenantTx(pool, actor.tenantId, (cl) =>
        labId
          ? cl
              .query(
                "SELECT id, laboratorio_id, codigo_puesto, etiqueta, condicion FROM puestos_trabajo WHERE condicion = 'HABILITADO' AND laboratorio_id = $1",
                [labId]
              )
              .then((r) => r.rows)
          : cl
              .query("SELECT id, laboratorio_id, codigo_puesto, etiqueta, condicion FROM puestos_trabajo WHERE condicion = 'HABILITADO'")
              .then((r) => r.rows)
      );
      return okJson({ puestosDisponibles });
    });
  }
});
