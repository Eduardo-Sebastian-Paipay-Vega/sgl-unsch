import { UserRole, type DependencyStatus } from '@sgl-unsch/contracts';
import {
  KyselyAuditRepository,
  getAuditLog,
  liveness,
  queryAuditLogs,
  readiness,
  type IntegrityDatabase
} from '@sgl-unsch/integrity-core';
import { DomainError } from '@sgl-unsch/core-kernel';
import { createDomainWorker, problemResponse, requireRoles } from '../../../shared/domain-worker';
import { HyperdriveDbPort, kyselyOf } from '../../../shared/db-hyperdrive';
import { okJson, type SessionDoNamespaceLike } from '../../../shared/http-kernel';
import { resolveHyperdrivePool, type HyperdriveBinding, type SqlPoolLike } from '../../../shared/hyperdrive-db';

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
const auditRepo = new KyselyAuditRepository((tx) => kyselyOf<IntegrityDatabase>(tx));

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

async function pingDatabase(env: IntegrityWorkerEnv): Promise<DependencyStatus> {
  const pool = resolveHyperdrivePool(env.HYPERDRIVE, env.POOL);
  if (!pool) return 'not_configured';
  try {
    await pool.query('SELECT 1');
    return 'up';
  } catch {
    return 'down';
  }
}

async function readinessOf(env: IntegrityWorkerEnv) {
  return readiness({
    startedAtMs: startedAt,
    nowMs: Date.now(),
    version: env.APP_VERSION ?? '1.0.0',
    database: await pingDatabase(env),
    sessionStore: env.SESSION_DO ? 'up' : 'not_configured'
  });
}

export default createDomainWorker<IntegrityWorkerEnv>({
  name: 'integrity',
  routes(app) {
    // Sondas (RF-040): sin sobre `ApiResponse`, igual que `@SkipTransform()` en NestJS.
    app.get('/health/live', (c) => c.json(liveness({ startedAtMs: startedAt, nowMs: Date.now() })));
    app.get('/health/ready', async (c) => {
      const result = await readinessOf(c.env);
      return c.json(result, result.status === 'ok' ? 200 : 503);
    });
    app.get('/api/v1/health', async (c) => c.json(await readinessOf(c.env)));

    // RF-037: visor de auditoría WORM, exclusivo de ADMIN (contrato de NestJS `GET /integrity/audit-logs`).
    const deps = (env: IntegrityWorkerEnv) => ({
      db: HyperdriveDbPort.fromBinding(env.HYPERDRIVE, env.POOL),
      audit: auditRepo
    });
    app.get('/api/v1/integrity/audit-logs', requireRoles<IntegrityWorkerEnv>([UserRole.ADMIN]), async (c) => {
      const q = c.req.query();
      const data = await queryAuditLogs(deps(c.env), c.get('requestContext')!, {
        usuarioId: q.usuarioId,
        entidad: q.entidad,
        accion: q.accion,
        correlationId: q.correlationId,
        fechaDesde: q.fechaDesde,
        fechaHasta: q.fechaHasta,
        page: q.page,
        pageSize: q.pageSize
      });
      return okJson(data);
    });
    app.get('/api/v1/integrity/audit-logs/:id', requireRoles<IntegrityWorkerEnv>([UserRole.ADMIN]), async (c) => {
      return okJson(await getAuditLog(deps(c.env), c.get('requestContext')!, c.req.param('id') ?? ''));
    });

    // Ruta INTERNA (no pública, fuera del contrato OpenAPI): despacho manual del outbox.
    app.post('/internal/outbox/dispatch', async (c) => {
      const secret = c.req.header('x-edge-secret');
      if (!c.env.EDGE_INTERNAL_SECRET || secret !== c.env.EDGE_INTERNAL_SECRET) {
        return problemResponse(new DomainError(401, 'UNAUTHORIZED', 'X-Edge-Secret inválido'), '/internal/outbox/dispatch', c.get('correlationId'));
      }
      return okJson(await dispatchOutbox(c.env));
    });
  },
  async scheduled(_event, env) {
    await dispatchOutbox(env);
  }
});
