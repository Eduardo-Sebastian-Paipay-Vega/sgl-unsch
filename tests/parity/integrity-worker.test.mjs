import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bundleImport } from './_helpers.mjs';

const mod = await bundleImport('infra/cloudflare/workers/integrity/src/index.ts');
const worker = mod.default;
const TENANT = '11111111-1111-4111-8111-111111111111';
const ROW_ID = '22222222-2222-4222-8222-222222222222';

function sessionDo(roles) {
  return {
    idFromName: (n) => n,
    get: () => ({
      fetch: async () =>
        Response.json({ active: true, session: { user: { id: 'u1', email: 'a@unsch.edu.pe', roles, scope: { tenantId: TENANT } }, csrfToken: 'csrf' } })
    })
  };
}

function fakePool({ failOn, rows = [] } = {}) {
  const log = [];
  const client = {
    async query(text, values) {
      log.push({ text, values });
      if (failOn && failOn.test(text)) throw new Error('password=secreto en la consulta');
      if (/count\(/i.test(text)) return { rows: [{ total: String(rows.length) }], rowCount: 1 };
      if (/from "auditoria_eventos"/i.test(text)) return { rows, rowCount: rows.length };
      return { rows: [], rowCount: 0 };
    },
    release() {}
  };
  return { log, pool: { connect: async () => client, query: async (t, v) => client.query(t, v), end: async () => {} } };
}

const row = { id: ROW_ID, usuario_id: null, actor_sistema: 'SISTEMA', accion: 'LOGIN', entidad: 'usuarios', entidad_id: null, detalles: { a: 1 }, direccion_ip: '10.0.0.1', agente_usuario: 'ua', correlation_id: 'c1', fecha_evento: new Date('2026-12-13T10:00:00.000Z') };

const call = (env, path, init = {}) => worker.fetch(new Request(`https://api.test${path}`, init), { DEFAULT_TENANT_ID: TENANT, ...env }, { waitUntil() {} });
const withSid = (extra = {}) => ({ headers: { cookie: 'sgl_sid=abc', ...extra } });

test('health: forma, cabeceras de trazabilidad y de seguridad', async () => {
  const res = await call({ SESSION_DO: sessionDo(['ADMIN']) }, '/health/live', { headers: { 'x-correlation-id': 'abc-123' } });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(Object.keys(body).sort(), ['status', 'timestamp', 'uptimeSeconds']);
  assert.equal(res.headers.get('x-correlation-id'), 'abc-123');
  assert.equal(res.headers.get('x-served-by'), 'worker');
  assert.equal(res.headers.get('x-route-mode'), 'worker');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
});

test('health/ready: 200 con DB y SessionDO; 503 degradado si la DB cae; /api/v1/health siempre 200', async () => {
  const up = fakePool();
  const ok = await call({ SESSION_DO: sessionDo([]), POOL: up.pool }, '/health/ready');
  assert.equal(ok.status, 200);
  const b = await ok.json();
  assert.deepEqual(Object.keys(b).sort(), ['services', 'status', 'timestamp', 'uptimeSeconds', 'version']);
  assert.deepEqual(b.services, { database: 'up', redis: 'not_configured' });
  const down = fakePool({ failOn: /select 1/i });
  const bad = await call({ SESSION_DO: sessionDo([]), POOL: down.pool }, '/health/ready');
  assert.equal(bad.status, 503);
  assert.equal((await bad.json()).services.database, 'down');
  const none = await call({ SESSION_DO: sessionDo([]) }, '/health/ready');
  assert.equal(none.status, 503);
  assert.equal((await none.json()).services.database, 'not_configured');
  const sum = await call({ SESSION_DO: sessionDo([]), POOL: down.pool }, '/api/v1/health');
  assert.equal(sum.status, 200);
  assert.equal((await sum.json()).status, 'degraded');
});

test('audit-logs: 401 sin sesión y 403 sin rol ADMIN, en Problem Details de NestJS', async () => {
  const anon = await call({ SESSION_DO: sessionDo(['ADMIN']) }, '/api/v1/integrity/audit-logs');
  assert.equal(anon.status, 401);
  assert.equal(anon.headers.get('content-type'), 'application/problem+json');
  const p = await anon.json();
  assert.equal(p.type, 'about:blank');
  assert.equal(p.title, 'Unauthorized');
  assert.equal(p.code, 'AUTH_SESSION_REQUIRED');
  assert.equal(p.path, '/api/v1/integrity/audit-logs');
  for (const role of ['DOCENTE', 'ESTUDIANTE', 'TECNICO', 'RESPONSABLE_LAB', 'RESPONSABLE_FACULTAD']) {
    const r = await call({ SESSION_DO: sessionDo([role]) }, '/api/v1/integrity/audit-logs', withSid());
    assert.equal(r.status, 403, role);
    assert.equal((await r.json()).code, 'OPERATION_NOT_ALLOWED_FOR_ROLE');
  }
});

test('audit-logs: ADMIN recibe el sobre y PaginatedResult; toda consulta dentro de BEGIN + set_config(…, true)', async () => {
  const { pool, log } = fakePool({ rows: [row] });
  const res = await call({ SESSION_DO: sessionDo(['ADMIN']), POOL: pool }, '/api/v1/integrity/audit-logs?page=1&pageSize=20&entidad=usuarios', withSid());
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.deepEqual(Object.keys(body.data).sort(), ['items', 'page', 'pageSize', 'total', 'totalPages']);
  assert.equal(body.data.items[0].fechaEvento, '2026-12-13T10:00:00.000Z');
  assert.equal(body.data.items[0].usuarioId, null);
  assert.equal('agente_usuario' in body.data.items[0], false);
  // Orden y alcance transaccional
  assert.match(log[0].text, /^BEGIN READ ONLY$/);
  assert.match(log[1].text, /set_config\('app\.tenant_id', \$1, true\)/);
  assert.deepEqual(log[1].values, [TENANT, TENANT, 'GLOBAL', '0']); // ADMIN de la institución por defecto ⇒ GLOBAL (igual que NestJS)
  assert.ok(!log.some((l) => /, false\)/.test(l.text)), 'ninguna GUC con alcance de sesión');
  assert.match(log.at(-1).text, /^COMMIT$/);
  const business = log.filter((l) => /auditoria_eventos/.test(l.text));
  assert.ok(business.length >= 2);
  const firstBiz = log.indexOf(business[0]);
  assert.ok(firstBiz > 1, 'ninguna consulta de negocio antes del set_config');
});

test('audit-logs/:id: 400 UUID inválido, 404 AUDIT_LOG_NOT_FOUND, 200 con agenteUsuario', async () => {
  const env = (rows) => ({ SESSION_DO: sessionDo(['ADMIN']), POOL: fakePool({ rows }).pool });
  const bad = await call(env([]), '/api/v1/integrity/audit-logs/no-uuid', withSid());
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).detail, 'La petición contiene datos inválidos');
  const nf = await call(env([]), `/api/v1/integrity/audit-logs/${ROW_ID}`, withSid());
  assert.equal(nf.status, 404);
  const p = await nf.json();
  assert.equal(p.code, 'AUDIT_LOG_NOT_FOUND');
  assert.equal(nf.headers.get('x-strangler-unhandled'), null, 'un 404 de negocio NO dispara el fallback');
  const ok = await call(env([row]), `/api/v1/integrity/audit-logs/${ROW_ID}`, withSid());
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).data.agenteUsuario, 'ua');
});

test('seguridad: 5xx sin mensaje interno; correlación inválida reemplazada; fecha inválida 400', async () => {
  const boom = fakePool({ failOn: /count\(/i, rows: [row] });
  const res = await call({ SESSION_DO: sessionDo(['ADMIN']), POOL: boom.pool }, '/api/v1/integrity/audit-logs', withSid({ 'x-correlation-id': 'a b;c' }));
  assert.equal(res.status, 500);
  const txt = await res.text();
  assert.ok(!txt.includes('secreto'));
  const p = JSON.parse(txt);
  assert.equal(p.detail, 'Error interno del servidor');
  assert.match(res.headers.get('x-correlation-id'), /^[0-9a-f-]{36}$/);
  assert.ok(boom.log.some((l) => l.text === 'ROLLBACK'));
  const d = await call({ SESSION_DO: sessionDo(['ADMIN']), POOL: fakePool().pool }, '/api/v1/integrity/audit-logs?fechaDesde=x', withSid());
  assert.equal(d.status, 400);
});

test('rutas no migradas ⇒ 404 + X-Strangler-Unhandled (fallback del Gateway); /auditoria heredada ya no existe', async () => {
  for (const path of ['/api/v1/health/metrics', '/api/v1/auditoria', '/api/v1/no-existe']) {
    const r = await call({ SESSION_DO: sessionDo(['ADMIN']) }, path, withSid());
    assert.equal(r.status, 404, path);
    assert.equal(r.headers.get('x-strangler-unhandled'), '1', path);
  }
});

test('ruta interna del outbox exige X-Edge-Secret', async () => {
  const env = { SESSION_DO: sessionDo([]), POOL: fakePool().pool, EDGE_INTERNAL_SECRET: 's3' };
  assert.equal((await call(env, '/internal/outbox/dispatch', { method: 'POST' })).status, 401);
  assert.equal((await call(env, '/internal/outbox/dispatch', { method: 'POST', headers: { 'x-edge-secret': 'mal' } })).status, 401);
  const ok = await call(env, '/internal/outbox/dispatch', { method: 'POST', headers: { 'x-edge-secret': 's3' } });
  assert.equal(ok.status, 200);
  assert.deepEqual((await ok.json()).data, { claimed: 0, published: 0 });
});
