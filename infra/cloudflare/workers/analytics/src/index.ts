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
import { type KvNamespaceLike } from '../../../shared/kv-catalog-cache';

export interface AnalyticsWorkerEnv {
  DEFAULT_TENANT_ID: string;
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

export default {
  async fetch(request: Request, env: AnalyticsWorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const correlationId = request.headers.get('x-correlation-id') ?? crypto.randomUUID();
    const pool = resolveHyperdrivePool(env.HYPERDRIVE, env.POOL);

    try {
      // El dashboard operativo vive en NestJS (`GET /api/v1/dashboard/resumen`); el alias `/analytics/dashboard` se retiró (M1-07).

      // 2. Exportación CSV masiva mediante Web Streams en bloques de 500 filas (RF-035, RNF-REN-06)
      const exportMatch = url.pathname.match(/^\/api\/v1\/exportacion\/([^/]+)$/);
      if (request.method === 'GET' && exportMatch) {
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO]
        });
        const recurso = exportMatch[1]!.toLowerCase();
        if (!ALLOWED_RESOURCES.has(recurso)) {
          throw new DomainWorkerError(400, 'INVALID_EXPORT_RESOURCE', `Recurso no exportable: ${recurso}`);
        }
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
            'X-Correlation-Id': correlationId
          }
        });
      }

      if (
        request.method === 'GET' &&
        ['/api/v1/auditoria/consistencia', '/api/v1/iot/telemetria-ambiental/alertas'].includes(url.pathname)
      ) {
        const actor = await authorizeRequest(request, env, {
          roles: [UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO]
        });
        if (!pool) throw new DomainWorkerError(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado');
        const sql =
          url.pathname === '/api/v1/auditoria/consistencia'
            ? 'SELECT * FROM auditorias_consistencia ORDER BY ejecutado_en DESC LIMIT 20'
            : 'SELECT * FROM lecturas_iot_ambiental WHERE alerta_umbral = true ORDER BY capturado_en DESC LIMIT 50';
        const rows = await withHyperdriveTenantTx(pool, actor.tenantId, (c) => c.query(sql).then((r) => r.rows));
        return okJson(rows);
      }

      return problemJson(404, 'NOT_FOUND', 'Ruta no encontrada en analytics-worker', url.pathname, correlationId, {
        'X-Strangler-Unhandled': '1'
      });
    } catch (err) {
      return handleWorkerError(err, url.pathname, correlationId);
    }
  }
};
