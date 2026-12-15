import { AssetPatrimonialStatus, FailureCategory, IncidentPriority, UserRole, type IncidentStatus } from '@sgl-unsch/contracts';
import { createDomainWorker } from '../../../shared/domain-worker';
import {
  authorizeRequest,
  DomainWorkerError,
  okJson,
  parseIfMatchVersion,
  type SessionDoNamespaceLike
} from '../../../shared/http-kernel';
import { resolveHyperdrivePool, withHyperdriveTenantTx, type HyperdriveBinding, type SqlPoolLike } from '../../../shared/hyperdrive-db';
import { assertWorkerIncidentTransition } from './policies';

export interface SupportWorkerEnv {
  DEFAULT_TENANT_ID: string;
  APP_VERSION?: string;
  HYPERDRIVE?: HyperdriveBinding;
  POOL?: SqlPoolLike;
  SESSION_DO: SessionDoNamespaceLike;
}

const SIMPLIFIED_TABLE_MAP: Readonly<Record<string, string>> = {
  '/api/v1/metrologia/calibraciones': 'calibraciones_metrologia',
  '/api/v1/mantenimiento/repuestos': 'repuestos_almacen',
  '/api/v1/conocimiento/articulos': 'articulos_conocimiento'
};

export default createDomainWorker<SupportWorkerEnv>({
  name: 'support',
  routes(app) {
    // 1. Reporte anónimo y directo vía QR público (P-02, RF-047 / RF-059)
    app.post('/api/v1/public/activos/qr/:token/incidencias', async (c) => {
      const body = (await c.req.raw.json().catch(() => null)) as {
        tituloFalla?: string;
        descripcion?: string;
        categoriaFalla?: FailureCategory;
      } | null;
      if (!body?.tituloFalla || !body?.descripcion) {
        throw new DomainWorkerError(400, 'VALIDATION_ERROR', 'tituloFalla y descripcion son obligatorios');
      }
      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      if (!pool) {
        throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
      }
      const token = decodeURIComponent(c.req.param('token') ?? '');

      const created = await withHyperdriveTenantTx(pool, c.env.DEFAULT_TENANT_ID, async (client) => {
        const assetRes = await client.query<{ id: string; laboratorio_id: string; situacion_patrimonial: string }>(
          'SELECT id, laboratorio_id, situacion_patrimonial FROM activos WHERE token_publico_qr = $1',
          [token]
        );
        const asset = assetRes.rows[0];
        if (!asset) {
          throw new DomainWorkerError(404, 'ASSET_NOT_FOUND', 'Ficha QR no encontrada');
        }
        if (asset.situacion_patrimonial === AssetPatrimonialStatus.DE_BAJA) {
          throw new DomainWorkerError(422, 'ASSET_DECOMMISSIONED', 'No se puede reportar sobre un activo DE_BAJA');
        }

        const ticket = await client.query<{ id: string; codigo_ticket: string }>(
          `INSERT INTO tickets_incidencia (
             tenant_id, codigo_ticket, activo_id, laboratorio_id, reportado_por_id,
             titulo_falla, descripcion, categoria_falla, prioridad, estado, informante_externo
           ) VALUES ($1, $2, $3, $4, NULL, $5, $6, $7, $8, 'REGISTRADA', 'ANÓNIMO (QR PÚBLICO)')
           RETURNING *`,
          [
            c.env.DEFAULT_TENANT_ID,
            `INC-${Date.now()}`,
            asset.id,
            asset.laboratorio_id,
            body.tituloFalla!.trim(),
            body.descripcion!.trim(),
            body.categoriaFalla ?? FailureCategory.HARDWARE,
            IncidentPriority.MEDIA
          ]
        );

        await client.query("UPDATE activos SET condicion_tecnica = 'EN_FALLA', version = version + 1 WHERE id = $1", [
          asset.id
        ]);

        const evt = await client.query<{ id: string }>(
          `INSERT INTO eventos_dominio (tenant_id, entidad, entidad_id, tipo_evento, estado_nuevo, actor_sistema)
           VALUES ($1, 'INCIDENCIA', $2, 'REGISTRO_INCIDENCIA_ANONIMA', 'REGISTRADA', 'PUBLIC_QR')
           RETURNING id`,
          [c.env.DEFAULT_TENANT_ID, ticket.rows[0]!.id]
        );
        if (evt.rows[0]?.id) {
          await client.query(
            `INSERT INTO outbox_despacho (evento_id, tenant_id, topico, estado)
             VALUES ($1, $2, 'sgl.incidencia.registro_incidencia_anonima', 'PENDIENTE')`,
            [evt.rows[0].id, c.env.DEFAULT_TENANT_ID]
          );
        }
        return ticket.rows[0];
      });

      return okJson(created, 201);
    });

    // 2. Transición de estado de incidencia con If-Match (RF-030)
    app.patch('/api/v1/incidencias/:id/estado', async (c) => {
      const actor = await authorizeRequest(c.req.raw, c.env, {
        roles: [UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO]
      });
      const expectedVersion = parseIfMatchVersion(c.req.raw);
      const body = (await c.req.raw.json().catch(() => null)) as {
        estado?: IncidentStatus;
        motivoCancelacion?: string;
        observacionReapertura?: string;
      } | null;
      if (!body?.estado) {
        throw new DomainWorkerError(400, 'VALIDATION_ERROR', 'estado es obligatorio');
      }
      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      if (!pool) {
        throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
      }
      const incId = c.req.param('id')!;

      const updated = await withHyperdriveTenantTx(pool, actor.tenantId, async (client) => {
        const cur = await client.query<{ id: string; estado: IncidentStatus; version: number }>(
          'SELECT id, estado, version FROM tickets_incidencia WHERE id = $1',
          [incId]
        );
        const ticket = cur.rows[0];
        if (!ticket) {
          throw new DomainWorkerError(404, 'INCIDENT_NOT_FOUND', 'Incidencia no encontrada');
        }
        if (ticket.version !== expectedVersion) {
          throw new DomainWorkerError(412, 'PRECONDITION_FAILED', 'Conflicto de versión If-Match');
        }
        assertWorkerIncidentTransition(ticket.estado, body.estado!, body);

        const upd = await client.query(
          `UPDATE tickets_incidencia SET estado = $1, version = version + 1
           WHERE id = $2 AND version = $3 RETURNING id, estado, version`,
          [body.estado, incId, expectedVersion]
        );
        return upd.rows[0];
      });
      return okJson(updated);
    });

    for (const [routePath, tableName] of Object.entries(SIMPLIFIED_TABLE_MAP)) {
      app.get(routePath, async (c) => {
        const actor = await authorizeRequest(c.req.raw, c.env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO]
        });
        const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
        if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        const rows = await withHyperdriveTenantTx(pool, actor.tenantId, (cl) =>
          cl.query(`SELECT * FROM ${tableName} ORDER BY creado_en DESC LIMIT 100`).then((r) => r.rows)
        );
        return okJson(rows);
      });
    }
  }
});
