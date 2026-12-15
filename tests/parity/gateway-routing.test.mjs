import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bundleImport } from './_helpers.mjs';

const gwMod = await bundleImport('infra/cloudflare/edge-gateway/src/index.ts', {
  external: ['pg', 'cloudflare:workers'],
  platform: 'neutral'
});
const gateway = gwMod.default;
const { resolveDomainService } = gwMod;

function makeEnv(hits) {
  const svc = (name) => ({
    name,
    async fetch(req) {
      hits.push({ svc: name, url: req.url, method: req.method });
      return Response.json({ routedTo: name });
    }
  });
  return {
    DEFAULT_TENANT_ID: '00000000-0000-4000-8000-000000000001',
    ALLOWED_JIT_DOMAIN: 'unsch.edu.pe',
    SESSION_DO: { idFromName: (n) => n, get: () => ({ fetch: async () => Response.json({ active: false }) }) },
    LAB_ROOM_DO: { idFromName: (n) => n, get: () => ({ fetch: async () => new Response('ok') }) },
    DOMAIN_EVENTS_QUEUE: { async send() {} },
    IDENTITY_SVC: svc('identity'),
    ASSETS_SVC: svc('assets'),
    SUPPORT_SVC: svc('support'),
    ANALYTICS_SVC: svc('analytics'),
    INTEGRITY_SVC: svc('integrity'),
    ACADEMIC_SVC: svc('academic'),
    ORIGIN_API_SERVICE: svc('origin')
  };
}

test('G-01: colisiones de prefijos se resuelven por método + patrón exacto', () => {
  const env = makeEnv([]);
  assert.equal(resolveDomainService('/api/v1/auditoria/consistencia', 'GET', env)?.name, 'analytics');
  assert.equal(resolveDomainService('/api/v1/laboratorios/lab-1/layout', 'GET', env)?.name, 'analytics');
  assert.equal(resolveDomainService('/api/v1/laboratorios/lab-1/layout', 'PUT', env)?.name, 'analytics');
  assert.equal(resolveDomainService('/api/v1/laboratorios/lab-1/estaciones', 'GET', env)?.name, 'assets');
  assert.equal(resolveDomainService('/api/v1/laboratorios/muestras/custodia', 'POST', env)?.name, 'assets');
  assert.equal(resolveDomainService('/api/v1/prestamos/kits', 'GET', env)?.name, 'support');
  assert.equal(resolveDomainService('/api/v1/prestamos', 'GET', env)?.name, 'assets');
});

test('G-02: /api/v1/telemetria/analizar-anomalias va a analytics y /telemetria/ingesta a assets', () => {
  const env = makeEnv([]);
  assert.equal(resolveDomainService('/api/v1/telemetria/analizar-anomalias', 'POST', env)?.name, 'analytics');
  assert.equal(resolveDomainService('/api/v1/telemetria/ingesta', 'POST', env)?.name, 'assets');
  assert.equal(resolveDomainService('/api/v1/telemetria/lecturas', 'POST', env)?.name, 'assets');
});

test('G-03: GET /api/v1/activos/:id/historial va a analytics y GET /api/v1/activos/:id a assets', () => {
  const env = makeEnv([]);
  assert.equal(resolveDomainService('/api/v1/activos/123/historial', 'GET', env)?.name, 'analytics');
  assert.equal(resolveDomainService('/api/v1/activos/123', 'GET', env)?.name, 'assets');
});

test('G-04: rutas públicas, landing y health/metrics tienen Worker propietario asignado', () => {
  const env = makeEnv([]);
  assert.equal(resolveDomainService('/api/v1/public/estadisticas', 'GET', env)?.name, 'analytics');
  assert.equal(resolveDomainService('/api/v1/public/laboratorios', 'GET', env)?.name, 'analytics');
  assert.equal(resolveDomainService('/api/v1/landing/imagenes', 'GET', env)?.name, 'analytics');
  assert.equal(resolveDomainService('/api/v1/landing/imagenes/hero', 'POST', env)?.name, 'analytics');
  assert.equal(resolveDomainService('/api/v1/landing/colecciones', 'GET', env)?.name, 'analytics');
  assert.equal(resolveDomainService('/api/v1/health/metrics', 'GET', env)?.name, 'integrity');
  // Edge R2 directo no delega a ningún Worker de dominio
  assert.equal(resolveDomainService('/api/v1/public/landing-media/manifest.json', 'GET', env), undefined);
});

test('G-05: decide el destino antes de leer el cuerpo y nunca llama request.clone() en POST con cuerpo', async () => {
  const hits = [];
  const env = makeEnv(hits);

  for (const [url, expectedSvc] of [
    ['https://edge/api/v1/laboratorios', 'identity'],
    ['https://edge/api/v1/evidencias', 'origin']
  ]) {
    const req = new Request(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ payload: 'grande' })
    });
    let cloneCalled = 0;
    req.clone = () => {
      cloneCalled++;
      throw new Error('G-05 violado: no debe llamarse request.clone()');
    };
    const res = await gateway.fetch(req, env, { waitUntil() {} });
    assert.equal(res.status, 200);
    assert.equal(cloneCalled, 0);
    assert.equal(hits.at(-1)?.svc, expectedSvc);
  }
});
