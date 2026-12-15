import { UserRole } from '@sgl-unsch/contracts';
import { createDomainWorker } from '../../../shared/domain-worker';
import {
  authorizeRequest,
  DomainWorkerError,
  okJson,
  type SessionDoNamespaceLike
} from '../../../shared/http-kernel';
import { resolveHyperdrivePool, withHyperdriveTenantTx, type HyperdriveBinding, type SqlPoolLike } from '../../../shared/hyperdrive-db';
import { type KvNamespaceLike } from '../../../shared/kv-catalog-cache';

export interface AnalyticsWorkerEnv {
  DEFAULT_TENANT_ID: string;
  APP_VERSION?: string;
  HYPERDRIVE?: HyperdriveBinding;
  POOL?: SqlPoolLike;
  CONFIG_KV?: KvNamespaceLike;
  SESSION_DO: SessionDoNamespaceLike;
}

const EXPORT_BATCH_SIZE = 500;
const ALLOWED_RESOURCES = new Set(['activos', 'incidencias', 'mantenimientos']);

function csvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  return `"${s.replace(/"/g, '""')}"`;
}

export default createDomainWorker<AnalyticsWorkerEnv>({
  name: 'analytics',
  routes(app) {
    // 1. Exportación CSV masiva mediante Web Streams en bloques de 500 filas (RF-035, RNF-REN-06)
    app.get('/api/v1/exportacion/:recurso', async (c) => {
      const actor = await authorizeRequest(c.req.raw, c.env, {
        roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO]
      });
      const recurso = (c.req.param('recurso') ?? '').toLowerCase();
      if (!ALLOWED_RESOURCES.has(recurso)) {
        throw new DomainWorkerError(400, 'INVALID_EXPORT_RESOURCE', `Recurso no exportable: ${recurso}`);
      }
      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      if (!pool) {
        throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
      }

      const encoder = new TextEncoder();
      let offset = 0;
      let sentHeader = false;

      const stream = new ReadableStream<Uint8Array>({
        async pull(controller) {
          const rows = await withHyperdriveTenantTx(pool, actor.tenantId, async (client) => {
            const table =
              recurso === 'activos'
                ? 'activos'
                : recurso === 'incidencias'
                  ? 'tickets_incidencia'
                  : 'mantenimientos_correctivos';
            const res = await client.query<Record<string, unknown>>(
              `SELECT * FROM ${table} ORDER BY id ASC LIMIT $1 OFFSET $2`,
              [EXPORT_BATCH_SIZE, offset]
            );
            return res.rows;
          });

          if (rows.length === 0) {
            if (!sentHeader) {
              controller.enqueue(encoder.encode('\uFEFFsin_datos\r\n'));
            }
            controller.close();
            return;
          }

          let chunk = '';
          if (!sentHeader) {
            const headers = Object.keys(rows[0]!);
            chunk += `\uFEFF${headers.map(csvCell).join(',')}\r\n`;
            sentHeader = true;
          }
          for (const row of rows) {
            chunk += `${Object.values(row).map(csvCell).join(',')}\r\n`;
          }
          offset += rows.length;
          controller.enqueue(encoder.encode(chunk));

          if (rows.length < EXPORT_BATCH_SIZE) {
            controller.close();
          }
        }
      });

      return new Response(stream, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${recurso}-${new Date().toISOString().slice(0, 10)}.csv"`,
          'X-Correlation-Id': c.get('correlationId')
        }
      });
    });

    app.get('/api/v1/auditoria/consistencia', async (c) => {
      const actor = await authorizeRequest(c.req.raw, c.env, {
        roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO]
      });
      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
      const rows = await withHyperdriveTenantTx(pool, actor.tenantId, (cl) =>
        cl.query('SELECT * FROM auditorias_consistencia ORDER BY ejecutado_en DESC LIMIT 20').then((r) => r.rows)
      );
      return okJson(rows);
    });

    app.get('/api/v1/iot/telemetria-ambiental/alertas', async (c) => {
      const actor = await authorizeRequest(c.req.raw, c.env, {
        roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO]
      });
      const pool = resolveHyperdrivePool(c.env.HYPERDRIVE, c.env.POOL);
      if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
      const rows = await withHyperdriveTenantTx(pool, actor.tenantId, (cl) =>
        cl.query('SELECT * FROM lecturas_iot_ambiental WHERE alerta_umbral = true ORDER BY capturado_en DESC LIMIT 50').then((r) => r.rows)
      );
      return okJson(rows);
    });
  }
});
