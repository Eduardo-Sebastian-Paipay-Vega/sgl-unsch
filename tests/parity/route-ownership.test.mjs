import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bundleImport } from './_helpers.mjs';

const own = await bundleImport('infra/cloudflare/edge-gateway/src/route-ownership.ts');
const owned = await bundleImport('infra/cloudflare/edge-gateway/src/owned-route.ts');
const { ROUTE_TABLE } = await bundleImport('infra/cloudflare/edge-gateway/src/route-table.generated.ts');
const norm = await bundleImport('infra/cloudflare/shared/diff-normalizer.ts');
const shadowMod = await bundleImport('infra/cloudflare/edge-gateway/src/shadow.ts');

const table = own.compileRouteTable(ROUTE_TABLE);
const kvOf = (map) => ({ get: async (k) => (k in map ? map[k] : null) });
const entry = (o) => JSON.stringify(o);
const freshCache = () => new Map();
import { beforeEach } from 'node:test';
beforeEach(() => { own.clearOwnershipCache(); owned.clearOwnershipCache(); });
const AUDIT = 'GET /api/v1/integrity/audit-logs';

test('tabla: 169 operaciones y coincidencia por patrón', () => {
  assert.equal(ROUTE_TABLE.length, 169);
  assert.equal(own.matchRoute(table, 'GET', '/api/v1/integrity/audit-logs/abc')?.key, 'GET /api/v1/integrity/audit-logs/{id}');
  assert.equal(own.matchRoute(table, 'GET', '/api/v1/integrity/audit-logs')?.key, AUDIT);
  assert.equal(own.matchRoute(table, 'GET', '/api/v1/no-existe'), undefined);
});

test('sin entrada en KV ⇒ nest (default)', async () => {
  const d = await own.decideRoute({ kv: kvOf({}), table, method: 'GET', pathname: '/api/v1/integrity/audit-logs', cache: freshCache() });
  assert.equal(d.mode, 'nest');
  assert.equal(d.owner, 'nest');
  assert.equal(d.reason, 'no-entry');
});

test('fallos de KV, JSON inválido, modo u owner desconocidos ⇒ nest', async () => {
  const run = (kv) => own.decideRoute({ kv, table, method: 'GET', pathname: '/api/v1/integrity/audit-logs', cache: freshCache() });
  assert.equal((await run({ get: async () => { throw new Error('kv down'); } })).mode, 'nest');
  assert.equal((await run(undefined)).mode, 'nest');
  assert.equal((await run(kvOf({ [AUDIT]: '{no json' }))).reason, 'invalid-entry');
  assert.equal((await run(kvOf({ [AUDIT]: entry({ owner: 'integrity', mode: 'turbo' }) }))).mode, 'nest');
  assert.equal((await run(kvOf({ [AUDIT]: entry({ owner: 'otro', mode: 'worker' }) }))).mode, 'nest');
  assert.equal((await run(kvOf({ [AUDIT]: entry({ owner: 'integrity', mode: 'canary', canaryPercent: 150 }) }))).mode, 'nest');
  const slow = { get: () => new Promise((r) => setTimeout(() => r(entry({ owner: 'integrity', mode: 'worker' })), 400)) };
  const t0 = Date.now();
  const d = await own.decideRoute({ kv: slow, table, method: 'GET', pathname: '/api/v1/integrity/audit-logs', cache: freshCache(), kvTimeoutMs: 50 });
  assert.equal(d.reason, 'kv-timeout');
  assert.ok(Date.now() - t0 < 300);
});

test('FORCE_NEST y breaker abierto fuerzan nest; entrada válida se respeta', async () => {
  const kv = kvOf({ [AUDIT]: entry({ owner: 'integrity', mode: 'worker' }) });
  const base = { kv, table, method: 'GET', pathname: '/api/v1/integrity/audit-logs' };
  assert.equal((await own.decideRoute({ ...base, cache: freshCache() })).mode, 'worker');
  assert.equal((await own.decideRoute({ ...base, cache: freshCache(), forceNest: true })).reason, 'force-nest');
  let t = 0;
  const b = new own.RouteBreaker({ threshold: 3, windowMs: 1000, openMs: 5000, now: () => t });
  for (let i = 0; i < 3; i++) b.recordFailure(AUDIT);
  assert.equal(b.isOpen(AUDIT), true);
  assert.equal((await own.decideRoute({ ...base, cache: freshCache(), isOpen: b.isOpen })).reason, 'breaker-open');
  t = 6000;
  assert.equal(b.isOpen(AUDIT), false);
});

test('canary: asignación estable y proporcional', () => {
  assert.equal(own.canaryTarget(0, 'x'), 'nest');
  assert.equal(own.canaryTarget(100, 'x'), 'worker');
  assert.equal(own.canaryTarget(37, 'sid-abc'), own.canaryTarget(37, 'sid-abc'));
  let w = 0;
  for (let i = 0; i < 2000; i++) if (own.canaryTarget(10, `sid-${i}`) === 'worker') w++;
  assert.ok(w > 120 && w < 290, `proporción canary 10 % fuera de rango: ${w}/2000`);
});

function req(url = 'https://x.test/api/v1/integrity/audit-logs', init) {
  return new Request(url, init);
}
const json = (b, s = 200, h = {}) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json', ...h } });

function envWith(mode) {
  return { ROUTE_OWNERSHIP_ENABLED: '1', ROUTE_OWNERSHIP: kvOf({ [AUDIT]: entry(mode) }) };
}

test('resolveOwnedRoute: canary con Worker que lanza ⇒ fallback transparente a nest (sin 500) y fallback_total', async () => {
  owned.breaker.recordSuccess(AUDIT);
  const events = [];
  const res = await owned.resolveOwnedRoute(req(), envWith({ owner: 'integrity', mode: 'canary', canaryPercent: 100 }), {
    services: { integrity: { fetch: async () => { throw new Error('boom'); } } },
    origin: () => undefined,
    metrics: { emit: (n, t) => events.push([n, t.motivo]) }
  });
  assert.equal(res.response, undefined, 'continúa el flujo hacia NestJS');
  assert.equal(res.servedBy, 'nest');
  assert.deepEqual(events[0], ['fallback_total', 'exception']);
});

test('resolveOwnedRoute: canary con Worker 5xx en GET ⇒ nest; en POST escribe-y-falla NO se reintenta (D5)', async () => {
  owned.breaker.recordSuccess(AUDIT);
  const get = await owned.resolveOwnedRoute(req(), envWith({ owner: 'integrity', mode: 'canary', canaryPercent: 100 }), {
    services: { integrity: { fetch: async () => json({}, 500) } },
    origin: () => undefined
  });
  assert.equal(get.response, undefined);
  // POST: usar una ruta de escritura real del contrato
  const key = 'POST /api/v1/laboratorios';
  let writes = 0;
  const post = await owned.resolveOwnedRoute(
    req('https://x.test/api/v1/laboratorios', { method: 'POST', body: '{}' }),
    { ROUTE_OWNERSHIP_ENABLED: '1', ROUTE_OWNERSHIP: kvOf({ [key]: entry({ owner: 'identity', mode: 'canary', canaryPercent: 100 }) }) },
    {
      services: { identity: { fetch: async () => { writes++; throw new Error('escribió y falló'); } } },
      origin: () => { throw new Error('NO debe reintentarse en nest'); }
    }
  );
  assert.equal(writes, 1);
  assert.equal(post.response?.status, 502);
  assert.ok(!(await post.response.text()).includes('escribió'));
});

test('shadow: la respuesta primaria es de nest sin esperar al Worker lento; comparación vía waitUntil', async () => {
  owned.breaker.recordSuccess(AUDIT);
  const pending = [];
  const diffs = [];
  const t0 = Date.now();
  const res = await owned.resolveOwnedRoute(req(), envWith({ owner: 'integrity', mode: 'shadow', idempotent: true }), {
    services: {
      integrity: { fetch: async () => { await new Promise((r) => setTimeout(r, 600)); return json({ data: { total: 2 }, timestamp: 'otro' }); } }
    },
    origin: async () => json({ data: { total: 1 }, timestamp: 'uno' }),
    metrics: { emit: (n, t, v) => diffs.push([n, v]) },
    waitUntil: (p) => pending.push(p)
  });
  const elapsed = Date.now() - t0;
  assert.equal(res.servedBy, 'nest');
  assert.deepEqual(await res.response.json(), { data: { total: 1 }, timestamp: 'uno' });
  assert.ok(elapsed < 300, `la respuesta primaria esperó al Worker (${elapsed} ms)`);
  assert.equal(pending.length, 1);
  const r = await pending[0];
  assert.equal(r.outcome, 'diff');
  assert.equal(diffs[0][0], 'paridad_diff_total');
});

test('shadow: nunca aplica a escrituras ni a rutas sin idempotent; el Worker nunca llega al usuario', async () => {
  const key = 'POST /api/v1/laboratorios';
  let called = 0;
  const r = await owned.resolveOwnedRoute(
    req('https://x.test/api/v1/laboratorios', { method: 'POST', body: '{}' }),
    { ROUTE_OWNERSHIP_ENABLED: '1', ROUTE_OWNERSHIP: kvOf({ [key]: entry({ owner: 'identity', mode: 'shadow', idempotent: true }) }) },
    { services: { identity: { fetch: async () => { called++; return json({}); } } }, origin: async () => json({}) }
  );
  assert.equal(r.response, undefined);
  assert.equal(called, 0);
  const r2 = await owned.resolveOwnedRoute(req(), envWith({ owner: 'integrity', mode: 'shadow' }), {
    services: { integrity: { fetch: async () => { called++; return json({}); } } },
    origin: async () => json({})
  });
  assert.equal(r2.response, undefined);
  assert.equal(called, 0);
});

test('shadow: excepción y timeout del Worker no propagan', async () => {
  const bad = await shadowMod.runShadow({ key: 'k', request: req(), nestResponse: json({}), worker: { fetch: async () => { throw new Error('x'); } } });
  assert.equal(bad.outcome, 'error');
  const slow = await shadowMod.runShadow({ key: 'k', request: req(), nestResponse: json({}), worker: { fetch: () => new Promise(() => {}) }, timeoutMs: 40 });
  assert.equal(slow.outcome, 'timeout');
  const eq = await shadowMod.runShadow({ key: 'k', request: req(), nestResponse: json({ a: [1], timestamp: 'x' }), worker: { fetch: async () => json({ timestamp: 'y', a: [1] }) } });
  assert.equal(eq.outcome, 'equal');
});

test('normalizador: volátiles, orden de claves, fechas y arrays sin ORDER BY; sin valores en los diffs', () => {
  const a = { data: { items: [{ id: 'b', f: '2026-12-13T10:00:00+00:00' }, { id: 'a', f: '2026-12-13T10:00:00.000Z' }], total: 2 }, timestamp: '1', correlationId: 'x' };
  const b = { timestamp: '2', data: { total: 2, items: [{ f: '2026-12-13T10:00:00.000Z', id: 'a' }, { id: 'b', f: '2026-12-13T10:00:00.000Z' }] } };
  assert.equal(norm.compareNormalized(a, b, { unordered: ['data.items'] }).equal, true);
  assert.equal(norm.compareNormalized(a, b).equal, false, 'sin declarar unordered el orden importa');
  const d = norm.compareNormalized({ x: 'secreto-1' }, { x: 'secreto-2' });
  assert.equal(d.equal, false);
  assert.ok(!JSON.stringify(d).includes('secreto'));
  assert.equal(d.diffs[0].path, 'x');
});

test('NINGUNA ruta cambia de destino al desplegar: seed D1(a) reproduce el enrutamiento heredado en las 169 rutas', async () => {
  const gw = await bundleImport('infra/cloudflare/edge-gateway/src/index.ts', { external: ['pg', 'cloudflare:workers'], platform: 'neutral' }).catch((e) => e);
  assert.ok(gw.resolveDomainService, gw instanceof Error ? gw.message : 'Gateway sin resolveDomainService');
  const svc = (name) => ({ name });
  const env = { IDENTITY_SVC: svc('identity'), ASSETS_SVC: svc('assets'), SUPPORT_SVC: svc('support'), ANALYTICS_SVC: svc('analytics'), INTEGRITY_SVC: svc('integrity'), ACADEMIC_SVC: svc('academic') };
  const sample = (p) => p.replace(/\{[^}]+\}/g, '00000000-0000-4000-8000-000000000001');
  const seed = {};
  let workerRoutes = 0;
  for (const [method, pattern] of ROUTE_TABLE) {
    const legacy = gw.resolveDomainService(sample(pattern), method, env);
    if (legacy) {
      seed[`${method} ${pattern}`] = entry({ owner: legacy.name, mode: 'worker', chg: 'CHG-0013' });
      workerRoutes++;
    }
  }
  assert.ok(workerRoutes >= 30, `se esperaban ≥30 rutas hoy en Workers y hay ${workerRoutes}`);
  let diffs = 0;
  for (const [method, pattern] of ROUTE_TABLE) {
    const path = sample(pattern);
    const legacy = gw.resolveDomainService(path, method, env)?.name ?? 'nest';
    const d = await own.decideRoute({ kv: kvOf(seed), table, method, pathname: path, cache: freshCache() });
    if (d.owner !== legacy) diffs++;
  }
  assert.equal(diffs, 0);
  // Sin seed (D1 b) las mismas rutas irían a nest: se documenta como cambio de tráfico.
  const bare = await own.decideRoute({ kv: kvOf({}), table, method: 'GET', pathname: '/api/v1/integrity/audit-logs', cache: freshCache() });
  assert.equal(bare.owner, 'nest');
});
