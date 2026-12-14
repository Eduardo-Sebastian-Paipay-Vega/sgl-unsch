import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NotFoundError, ValidationError, createRequestContext, type DbPort, type TransactionContext } from '@sgl-unsch/core-kernel';
import { getAuditLog, liveness, queryAuditLogs, readiness, type AuditLogRepository, type AuditLogRow } from '../src/index.ts';

const TENANT = '11111111-1111-4111-8111-111111111111';
const ctx = createRequestContext({ correlationId: 'c', tenantId: TENANT });
const fakeTx = {} as TransactionContext;
let txCount = 0;
const db: DbPort = {
  async withTransaction(_c, fn) {
    txCount += 1;
    return fn(fakeTx);
  }
};
const row = (n: number): AuditLogRow => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  usuario_id: null,
  actor_sistema: 'SISTEMA',
  accion: 'X',
  entidad: 'activos',
  entidad_id: null,
  detalles: { a: n },
  direccion_ip: null,
  agente_usuario: 'ua',
  correlation_id: null,
  fecha_evento: new Date('2026-12-13T10:00:00.000Z')
});
const repo = (rows: AuditLogRow[], seen: unknown[] = []): AuditLogRepository => ({
  async findAuditLogs(_tx, f) {
    seen.push(f);
    return { items: rows, total: 45 };
  },
  async findAuditLogById(_tx, id) {
    return rows.find((r) => r.id === id);
  }
});

test('queryAuditLogs: forma PaginatedResult idéntica a NestJS', async () => {
  const seen: unknown[] = [];
  const res = await queryAuditLogs({ db, audit: repo([row(1)], seen) }, ctx, { page: '2', pageSize: '20', entidad: 'activos' });
  assert.equal(res.total, 45);
  assert.equal(res.totalPages, 3);
  assert.equal(res.page, 2);
  assert.equal(res.items[0]?.fechaEvento, '2026-12-13T10:00:00.000Z');
  assert.equal(res.items[0]?.usuarioId, null);
  assert.equal('agenteUsuario' in (res.items[0] as object), false);
  assert.deepEqual(Object.keys(res).sort(), ['items', 'page', 'pageSize', 'total', 'totalPages']);
  assert.equal((seen[0] as { entidad: string }).entidad, 'activos');
  assert.equal(txCount > 0, true);
});

test('queryAuditLogs: totalPages mínimo 1 y fecha inválida es 400', async () => {
  const empty = repo([]);
  empty.findAuditLogs = async () => ({ items: [], total: 0 });
  assert.equal((await queryAuditLogs({ db, audit: empty }, ctx, {})).totalPages, 1);
  await assert.rejects(() => queryAuditLogs({ db, audit: empty }, ctx, { fechaDesde: 'no-fecha' }), ValidationError);
});

test('getAuditLog: detalle con agenteUsuario; 404 con código de NestJS; UUID validado', async () => {
  const r = row(1);
  const d = await getAuditLog({ db, audit: repo([r]) }, ctx, r.id);
  assert.equal(d.agenteUsuario, 'ua');
  await assert.rejects(
    () => getAuditLog({ db, audit: repo([]) }, ctx, '00000000-0000-4000-8000-000000000009'),
    (e: unknown) => e instanceof NotFoundError && e.code === 'AUDIT_LOG_NOT_FOUND'
  );
  await assert.rejects(() => getAuditLog({ db, audit: repo([]) }, ctx, 'no-uuid'), ValidationError);
});

test('salud: contrato HealthCheckResult con redis=not_configured', () => {
  const base = { startedAtMs: 0, nowMs: 65_000, version: '1.0.0' };
  const ok = readiness({ ...base, database: 'up', sessionStore: 'up' });
  assert.equal(ok.status, 'ok');
  assert.deepEqual(ok.services, { database: 'up', redis: 'not_configured' });
  assert.equal(ok.uptimeSeconds, 65);
  assert.deepEqual(Object.keys(ok).sort(), ['services', 'status', 'timestamp', 'uptimeSeconds', 'version']);
  assert.equal(readiness({ ...base, database: 'down', sessionStore: 'up' }).status, 'degraded');
  assert.equal(readiness({ ...base, database: 'up', sessionStore: 'not_configured' }).status, 'degraded');
  assert.equal(readiness({ ...base, database: 'up', sessionStore: 'up', shuttingDown: true }).status, 'shutting_down');
  assert.deepEqual(Object.keys(liveness(base)).sort(), ['status', 'timestamp', 'uptimeSeconds']);
});
