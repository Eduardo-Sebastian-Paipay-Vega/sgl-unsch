/**
 * Pruebas automatizadas de la Fase 4 (`IMP-19` a `IMP-22`):
 * - IMP-19: worker-entry.ts (guard sgl_sid, rewrites /500 y /503, delegación /api/v1/*)
 * - IMP-20: withEdgeObservability + Edge Gateway (X-Correlation-Id, Analytics Engine, alertas 5xx)
 * - IMP-21: validación de umbrales RNF-REN-01..07 en los 3 scripts k6
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cache = new Map();

function loadTsModule(relPath) {
  const fullPath = path.resolve(root, relPath);
  if (cache.has(fullPath)) return cache.get(fullPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }
  });
  const mod = { exports: {} };
  cache.set(fullPath, mod.exports);
  const localRequire = (spec) => {
    const clean = spec.replace(/\.js$/, '');
    const base = path.resolve(path.dirname(fullPath), clean);
    for (const cand of [`${base}.ts`, path.join(base, 'index.ts')]) {
      if (fs.existsSync(cand)) return loadTsModule(path.relative(root, cand));
    }
    throw new Error(`Unexpected import ${spec} in ${relPath}`);
  };
  new Function('exports', 'require', 'module', outputText)(mod.exports, localRequire, mod);
  cache.set(fullPath, mod.exports);
  return mod.exports;
}

const webWorker = loadTsModule('infra/cloudflare/web/src/worker-entry.ts').default;
const { withEdgeObservability } = loadTsModule('infra/cloudflare/shared/observability.ts');
const edgeGateway = loadTsModule('infra/cloudflare/edge-gateway/src/index.ts').default;

async function run() {
  // 1. IMP-19: worker-entry.ts (guard, rewrites y API_GATEWAY)
  {
    const ssrHits = [];
    const apiHits = [];
    const env = {
      VINEXT_SSR: {
        async fetch(req) {
          ssrHits.push(new URL(req.url).pathname);
          return new Response('ssr-ok', { status: 200 });
        }
      },
      ASSETS: {
        async fetch(req) {
          ssrHits.push(new URL(req.url).pathname);
          return new Response('asset-ok', { status: 200 });
        }
      },
      API_GATEWAY: {
        async fetch(req) {
          apiHits.push(new URL(req.url).pathname);
          return Response.json({ ok: true });
        }
      }
    };

    const redir = await webWorker.fetch(new Request('https://web.unsch.edu.pe/activos?page=2'), env);
    assert.equal(redir.status, 307);
    assert.equal(redir.headers.get('location'), 'https://web.unsch.edu.pe/login?returnUrl=%2Factivos%3Fpage%3D2');

    const okPublic = await webWorker.fetch(new Request('https://web.unsch.edu.pe/qr/tok1'), env);
    assert.equal(okPublic.status, 200);

    const okAuth = await webWorker.fetch(
      new Request('https://web.unsch.edu.pe/activos', { headers: { cookie: 'sgl_sid=abc' } }),
      env
    );
    assert.equal(okAuth.status, 200);

    await webWorker.fetch(new Request('https://web.unsch.edu.pe/500'), env);
    await webWorker.fetch(new Request('https://web.unsch.edu.pe/503'), env);
    assert.ok(ssrHits.includes('/error/500') && ssrHits.includes('/mantenimiento'));

    const prevFetch = globalThis.fetch;
    let proxiedPath = null;
    globalThis.fetch = async (request) => {
      proxiedPath = new URL(request.url).pathname;
      return new Response('origin-next-ok', { status: 200 });
    };
    try {
      const originRes = await webWorker.fetch(
        new Request('https://staging.unsch.edu.pe/activos?pagina=2', { headers: { cookie: 'sgl_sid=abc' } }),
        { ...env, VINEXT_SSR: undefined, ORIGIN_WEB_URL: 'https://next-origin.staging.local' }
      );
      assert.equal(originRes.status, 200);
      assert.equal(proxiedPath, '/activos');
      await webWorker.fetch(
        new Request('https://staging.unsch.edu.pe/500'),
        { ...env, VINEXT_SSR: undefined, ORIGIN_WEB_URL: 'https://next-origin.staging.local' }
      );
      assert.equal(proxiedPath, '/error/500');
    } finally {
      globalThis.fetch = prevFetch;
    }

    await webWorker.fetch(new Request('https://web.unsch.edu.pe/api/v1/health'), env);
    assert.deepEqual(apiHits, ['/api/v1/health']);
  }

  // 2. IMP-20: Observabilidad (X-Correlation-Id, Analytics Engine, alertas 5xx)
  {
    const points = [];
    const alerts = [];
    const resOk = await edgeGateway.fetch(
      new Request('https://edge/health/live', { headers: { 'x-correlation-id': 'corr-test-123' } }),
      {
        DEFAULT_TENANT_ID: '00000000-0000-4000-8000-000000000001',
        ALLOWED_JIT_DOMAIN: 'unsch.edu.pe',
        SESSION_DO: {},
        LAB_ROOM_DO: {},
        DOMAIN_EVENTS_QUEUE: { async send() {} },
        ANALYTICS_ENGINE: { writeDataPoint: (p) => points.push(p) },
        ON_5XX_ALERT: (a) => alerts.push(a)
      }
    );
    assert.equal(resOk.status, 200);
    assert.equal(resOk.headers.get('x-correlation-id'), 'corr-test-123');
    assert.equal(points.length, 1);
    assert.equal(alerts.length, 0);

    const res503 = await withEdgeObservability(
      'edge-gateway',
      new Request('https://edge/api/v1/health'),
      {
        ANALYTICS_ENGINE: { writeDataPoint: (p) => points.push(p) },
        ON_5XX_ALERT: (a) => alerts.push(a)
      },
      async () => new Response('degraded', { status: 503 })
    );
    assert.equal(res503.status, 503);
    assert.ok(res503.headers.get('x-correlation-id'));
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].status, 503);
  }

  // 3. IMP-21: Umbrales RNF en scripts k6
  {
    const baseK6 = fs.readFileSync(path.join(root, 'tests/load/rnf-baseline.k6.js'), 'utf8');
    for (const marker of ['p(95)<500', 'p(95)<300', 'p(95)<2000', 'p(95)<50', 'p(99)<200', 'p(95)<1000', 'vus: 100']) {
      assert.ok(baseK6.includes(marker), `Falta umbral ${marker} en rnf-baseline.k6.js`);
    }
    const wsK6 = fs.readFileSync(path.join(root, 'tests/load/realtime-ws.k6.js'), 'utf8');
    assert.ok(wsK6.includes('vus: 50') && wsK6.includes('p(95)<1000'));
  }

  console.log('✓ Cloudflare Fase 4 (Web Worker, Observabilidad/Analytics Engine, k6 RNF): todas las pruebas pasaron');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
