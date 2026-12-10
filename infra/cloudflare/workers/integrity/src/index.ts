import { UserRole } from '@sgl-unsch/contracts';
import {
  authorizeRequest,
  handleWorkerError,
  okJson,
  problemJson,
  type SessionDoNamespaceLike
} from '../../../shared/http-kernel';
import { resolveHyperdrivePool, withHyperdriveTenantTx, type HyperdriveBinding, type SqlPoolLike } from '../../../shared/hyperdrive-db';

export interface IntegrityWorkerEnv {
  DEFAULT_TENANT_ID: string;
  APP_VERSION?: string;
  EDGE_INTERNAL_SECRET?: string;
  HYPERDRIVE?: HyperdriveBinding;
  POOL?: SqlPoolLike;
  SESSION_DO: SessionDoNamespaceLike;
  DOMAIN_EVENTS_QUEUE?: {
    send(msg: unknown): Promise<void>;
    sendBatch?(msgs: Array<{ body: unknown }>): Promise<void>;
  };
}

const startedAt = Date.now();

async function dispatchOutbox(env: IntegrityWorkerEnv, limit = 25) {
  const pool = resolveHyperdrivePool(env.HYPERDRIVE, env.POOL);
  if (!pool) throw new Error('DATABASE_NOT_CONFIGURED: outbox dispatch requires Hyperdrive');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const res = await client.query<{
      evento_id: string;
      tenant_id: string;
      topico: string;
      entidad: string;
      entidad_id: string;
      tipo_evento: string;
      datos: unknown;
    }>(
      `SELECT o.evento_id, o.tenant_id, o.topico, e.entidad, e.entidad_id, e.tipo_evento, e.datos
       FROM outbox_despacho o
       INNER JOIN eventos_dominio e ON e.id = o.evento_id
       WHERE o.estado = 'PENDIENTE'
       ORDER BY o.creado_en ASC
       LIMIT $1
       FOR UPDATE OF o SKIP LOCKED`,
      [limit]
    );
    if (res.rows.length === 0) {
      await client.query('COMMIT');
      return { claimed: 0, published: 0 };
    }
    if (env.DOMAIN_EVENTS_QUEUE) {
      const msgs = res.rows.map((r) => ({
        body: {
          eventId: r.evento_id,
          tenantId: r.tenant_id,
          topico: r.topico,
          type: r.tipo_evento,
          payload: r.datos
        }
      }));
      if (env.DOMAIN_EVENTS_QUEUE.sendBatch) {
        await env.DOMAIN_EVENTS_QUEUE.sendBatch(msgs);
      } else {
        for (const m of msgs) await env.DOMAIN_EVENTS_QUEUE.send(m.body);
      }
    }
    const ids = res.rows.map((r) => r.evento_id);
    await client.query(
      "UPDATE outbox_despacho SET estado = 'PUBLICADO', publicado_en = NOW() WHERE evento_id = ANY($1::uuid[])",
      [ids]
    );
    await client.query('COMMIT');
    return { claimed: res.rows.length, published: res.rows.length };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release?.();
  }
}

export default {
  async fetch(request: Request, env: IntegrityWorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const correlationId = request.headers.get('x-correlation-id') ?? crypto.randomUUID();
    const pool = resolveHyperdrivePool(env.HYPERDRIVE, env.POOL);

    try {
      if (request.method === 'GET' && url.pathname === '/health/live') {
        return Response.json({
          status: 'ok',
          timestamp: new Date().toISOString(),
          uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000)
        });
      }

      if (request.method === 'GET' && (url.pathname === '/health/ready' || url.pathname === '/api/v1/health')) {
        let dbStatus: 'up' | 'down' | 'not_configured' = pool ? 'down' : 'not_configured';
        if (pool) {
          try {
            await pool.query('SELECT 1');
            dbStatus = 'up';
          } catch {
            dbStatus = 'down';
          }
        }
        const sessionStatus = env.SESSION_DO ? 'up' : 'not_configured';
        const healthy = dbStatus === 'up' && sessionStatus === 'up';
        return Response.json(
          {
            status: healthy ? 'ok' : 'degraded',
            timestamp: new Date().toISOString(),
            uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
            version: env.APP_VERSION ?? '1.0.0',
            services: { database: dbStatus, sessionStore: sessionStatus }
          },
          { status: healthy ? 200 : 503 }
        );
      }

      if (request.method === 'GET' && url.pathname === '/api/v1/auditoria') {
        const actor = await authorizeRequest(request, env, { roles: [UserRole.ADMIN] });
        if (!pool) {
          return problemJson(503, 'DATABASE_NOT_CONFIGURED', 'Hyperdrive/Pool no configurado', url.pathname, correlationId);
        }
        const page = Math.max(1, Number(url.searchParams.get('page') ?? '1'));
        const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') ?? '20')));
        const offset = (page - 1) * pageSize;

        const data = await withHyperdriveTenantTx(pool, actor.tenantId, async (client) => {
          const rows = await client.query(
            `SELECT id, usuario_id, actor_sistema, accion, entidad, entidad_id, detalles, direccion_ip, correlation_id, fecha_evento
             FROM auditoria_eventos
             ORDER BY fecha_evento DESC
             LIMIT $1 OFFSET $2`,
            [pageSize, offset]
          );
          return { items: rows.rows, page, pageSize };
        });
        return okJson(data);
      }

      if (request.method === 'POST' && url.pathname === '/internal/outbox/dispatch') {
        const secret = request.headers.get('x-edge-secret');
        if (!env.EDGE_INTERNAL_SECRET || secret !== env.EDGE_INTERNAL_SECRET) {
          return problemJson(401, 'UNAUTHORIZED', 'X-Edge-Secret inválido', url.pathname, correlationId);
        }
        const stats = await dispatchOutbox(env);
        return okJson(stats);
      }

      return problemJson(404, 'NOT_FOUND', 'Ruta no encontrada en integrity-worker', url.pathname, correlationId, {
        'X-Strangler-Unhandled': '1'
      });
    } catch (err) {
      return handleWorkerError(err, url.pathname, correlationId);
    }
  },

  async scheduled(_event: unknown, env: IntegrityWorkerEnv): Promise<void> {
    await dispatchOutbox(env);
  }
};
