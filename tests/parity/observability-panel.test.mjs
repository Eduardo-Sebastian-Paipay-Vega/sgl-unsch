import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bundleImport } from './_helpers.mjs';
import { buildObservabilityPanel, formatPanelMarkdown } from '../../scripts/cloud/panel-observabilidad.mjs';

const gwMod = await bundleImport('infra/cloudflare/edge-gateway/src/index.ts', {
  external: ['pg', 'cloudflare:workers'],
  platform: 'neutral'
});
const gateway = gwMod.default;

test('E0-06 observabilidad: un 500 provocado aparece en el panel y en ON_5XX_ALERT con su routeKey y routeMode', async () => {
  const points = [];
  const alerts = [];
  const kvStore = {
    'GET /api/v1/integrity/audit-logs': JSON.stringify({ owner: 'integrity', mode: 'worker' }),
    'GET /api/v1/activos': JSON.stringify({ owner: 'assets', mode: 'canary', canaryPercent: 100 })
  };

  const env = {
    DEFAULT_TENANT_ID: '00000000-0000-4000-8000-000000000001',
    ALLOWED_JIT_DOMAIN: 'unsch.edu.pe',
    ROUTE_OWNERSHIP_ENABLED: '1',
    ROUTE_OWNERSHIP: { get: async (k) => kvStore[k] ?? null },
    SESSION_DO: { idFromName: (n) => n, get: () => ({ fetch: async () => Response.json({ active: false }) }) },
    LAB_ROOM_DO: { idFromName: (n) => n, get: () => ({ fetch: async () => new Response('ok') }) },
    DOMAIN_EVENTS_QUEUE: { async send() {} },
    ANALYTICS_ENGINE: { writeDataPoint: (p) => points.push(p) },
    ON_5XX_ALERT: (a) => alerts.push(a),
    INTEGRITY_SVC: {
      async fetch() {
        return new Response(JSON.stringify({ type: 'about:blank', status: 500, detail: 'Fallo simulado' }), {
          status: 500,
          headers: { 'Content-Type': 'application/problem+json' }
        });
      }
    },
    ASSETS_SVC: {
      async fetch() {
        return new Response(JSON.stringify({ status: 502 }), { status: 502 });
      }
    },
    ORIGIN_API_SERVICE: {
      async fetch() {
        return Response.json({ ok: true, from: 'origin' });
      }
    }
  };

  // 1. 5xx directo en modo worker
  const res500 = await gateway.fetch(new Request('https://edge/api/v1/integrity/audit-logs'), env, { waitUntil() {} });
  assert.equal(res500.status, 500);
  assert.equal(res500.headers.get('x-served-by'), 'worker');
  assert.equal(res500.headers.get('x-route-mode'), 'worker');

  // 2. Fallback desde canary cuando assets-worker responde 502 en GET
  const resFb = await gateway.fetch(new Request('https://edge/api/v1/activos'), env, { waitUntil() {} });
  assert.equal(resFb.status, 200);
  assert.equal(resFb.headers.get('x-served-by'), 'nest');
  assert.equal(resFb.headers.get('x-route-mode'), 'canary');

  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].routeKey, 'GET /api/v1/integrity/audit-logs');
  assert.equal(alerts[0].routeMode, 'worker');
  assert.equal(alerts[0].servedBy, 'worker');
  assert.equal(alerts[0].status, 500);

  const panel = buildObservabilityPanel(points);
  const row500 = panel.find((r) => r.routeKey === 'GET /api/v1/integrity/audit-logs');
  assert.ok(row500, 'Debe existir la fila del 500 en el panel');
  assert.equal(row500.routeMode, 'worker');
  assert.equal(row500.servedBy, 'worker');
  assert.equal(row500.errors5xx, 1);

  const rowFb = panel.find((r) => r.routeKey === 'GET /api/v1/activos');
  assert.ok(rowFb, 'Debe existir la fila del fallback en el panel');
  assert.equal(rowFb.routeMode, 'canary');
  assert.ok(rowFb.fallbacks >= 1);

  const md = formatPanelMarkdown(panel);
  assert.match(md, /GET \/api\/v1\/integrity\/audit-logs/);
});
