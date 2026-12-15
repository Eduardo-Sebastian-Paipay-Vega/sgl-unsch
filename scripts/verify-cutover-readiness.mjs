/**
 * Verificador de preparación para el corte real (E0-07 / IMP-22, cierra H-15):
 * Comprueba comportamiento real (no solo existencia de archivos):
 *  1. Artefactos y topología base sin `sgl-api` ni `sgl-redis` en `docker-compose.cloud-cutover.yml`.
 *  2. Salud `/health/ready` de los 6 Workers de dominio (`integrity`, `identity`, `assets`, `support`, `analytics`, `academic`)
 *     tanto con DB sana (HTTP 200) como con DB caída (HTTP 503).
 *  3. Ruta de fallback Strangler Fig en `edge-gateway` (`404 + X-Strangler-Unhandled: 1` y `canary` 5xx → `ORIGIN_API_SERVICE`).
 *  4. Lectura y modos de la tabla de propiedad `ROUTE_OWNERSHIP` (`nest`, `worker`, `canary`, `shadow`, KV error ⇒ `nest`, `FORCE_NEST=1` ⇒ `nest`).
 *  5. Conteo real de evidencias verificadas (`evidencias/O[1-6]/*.md`); con `--final-cutover` exige 169/169.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundleImport } from '../tests/parity/_helpers.mjs';
import { auditRouteParity } from './cloud/paridad-rutas.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const REQUIRED_PATHS = [
  'database/migrations/006_multi_tenant_rls.sql',
  'infra/cloudflare/edge-gateway/wrangler.jsonc',
  'infra/cloudflare/edge-gateway/src/index.ts',
  'infra/cloudflare/edge-gateway/src/durable-objects/session-do.ts',
  'infra/cloudflare/edge-gateway/src/durable-objects/lab-room-do.ts',
  'infra/cloudflare/edge-gateway/src/r2-handler.ts',
  'infra/cloudflare/shared/hyperdrive-db.ts',
  'infra/cloudflare/shared/kv-catalog-cache.ts',
  'infra/cloudflare/shared/http-kernel.ts',
  'infra/cloudflare/shared/observability.ts',
  'infra/cloudflare/workers/integrity/src/index.ts',
  'infra/cloudflare/workers/identity/src/index.ts',
  'infra/cloudflare/workers/assets/src/index.ts',
  'infra/cloudflare/workers/support/src/index.ts',
  'infra/cloudflare/workers/analytics/src/index.ts',
  'infra/cloudflare/workers/academic/src/index.ts',
  'infra/cloudflare/workflows/src/bulk-asset-import.workflow.ts',
  'infra/cloudflare/workflows/src/accreditation-dossier.workflow.ts',
  'infra/cloudflare/web/wrangler.jsonc',
  'infra/cloudflare/web/src/worker-entry.ts',
  'tests/load/rnf-baseline.k6.js',
  'tests/load/concurrency-and-spike.k6.js',
  'tests/load/realtime-ws.k6.js',
  'infra/docker/docker-compose.cloud-cutover.yml'
];

const DOMAIN_WORKERS = ['integrity', 'identity', 'assets', 'support', 'analytics', 'academic'];
const TENANT_ID = '00000000-0000-4000-8000-000000000001';

function makeHealthyPool() {
  return {
    async query() {
      return { rows: [{ '?column?': 1 }] };
    },
    async connect() {
      return { async query() { return { rows: [] }; }, release() {} };
    },
    async end() {}
  };
}

function makeDownPool() {
  return {
    async query() {
      throw new Error('db down');
    },
    async connect() {
      throw new Error('db down');
    },
    async end() {}
  };
}

function makeSessionDo() {
  return {
    idFromName: (n) => n,
    get: () => ({ fetch: async () => Response.json({ active: false }) })
  };
}

export async function verifyCutoverReadiness(options = {}) {
  const projectRoot = options.projectRoot ?? root;

  // 1. Artefactos y topología base
  const missing = REQUIRED_PATHS.filter((rel) => !fs.existsSync(path.join(projectRoot, rel)));
  if (missing.length > 0) {
    throw new Error(`Faltan artefactos para el corte final: ${missing.join(', ')}`);
  }

  const cutoverCompose = fs.readFileSync(path.join(projectRoot, 'infra', 'docker', 'docker-compose.cloud-cutover.yml'), 'utf8');
  if (/^\s*sgl-api\s*:/m.test(cutoverCompose) || /^\s*sgl-redis\s*:/m.test(cutoverCompose)) {
    throw new Error('docker-compose.cloud-cutover.yml no debe incluir los servicios retirados sgl-api ni sgl-redis');
  }

  // 2. Salud real `/health/ready` de los 6 Workers de dominio (o sondas HTTP remotas si baseUrl está definida)
  const workerResults = [];
  if (options.baseUrl) {
    const base = options.baseUrl.replace(/\/+$/, '');
    for (const ep of ['/health/live', '/health/ready', '/api/v1/health']) {
      const res = await fetch(`${base}${ep}`);
      if (!res.ok) {
        throw new Error(`Sonda remota ${base}${ep} respondió HTTP ${res.status}`);
      }
      workerResults.push({ name: ep, status: res.status });
    }
  } else {
    for (const name of DOMAIN_WORKERS) {
      const worker =
        options.workers?.[name] ??
        (await bundleImport(`infra/cloudflare/workers/${name}/src/index.ts`)).default;

      const okRes = await worker.fetch(
        new Request('https://worker.test/health/ready'),
        { DEFAULT_TENANT_ID: TENANT_ID, SESSION_DO: makeSessionDo(), POOL: makeHealthyPool() },
        { waitUntil() {} }
      );
      if (okRes.status !== 200) {
        throw new Error(`Worker "${name}" no respondió 200 en /health/ready (recibido: ${okRes.status})`);
      }
      const okBody = await okRes.json();
      if (okBody.status !== 'ok') {
        throw new Error(`Worker "${name}" devolvió status="${okBody.status}" en /health/ready con DB sana`);
      }

      const downRes = await worker.fetch(
        new Request('https://worker.test/health/ready'),
        { DEFAULT_TENANT_ID: TENANT_ID, SESSION_DO: makeSessionDo(), POOL: makeDownPool() },
        { waitUntil() {} }
      );
      if (downRes.status !== 503) {
        throw new Error(`Worker "${name}" debe responder 503 en /health/ready cuando la DB cae (recibido: ${downRes.status})`);
      }
      workerResults.push({ name, readyOk: okRes.status, readyDown: downRes.status });
    }
  }

  // 3 y 4. Fallback y lectura de tabla de propiedad ROUTE_OWNERSHIP en edge-gateway
  const gatewayMod =
    options.gatewayMod ??
    (await bundleImport('infra/cloudflare/edge-gateway/src/index.ts', {
      external: ['pg', 'cloudflare:workers'],
      platform: 'neutral'
    }));
  const gateway = options.gateway ?? gatewayMod.default;
  const clearOwnershipCache = gatewayMod.clearOwnershipCache ?? (() => {});

  const ownershipPoints = [];
  const kvMap = {
    'GET /api/v1/integrity/audit-logs': JSON.stringify({ owner: 'integrity', mode: 'worker' }),
    'GET /api/v1/activos': JSON.stringify({ owner: 'assets', mode: 'canary', canaryPercent: 100 }),
    'GET /api/v1/facultades': JSON.stringify({ owner: 'identity', mode: 'shadow', idempotent: true })
  };
  const gwEnvBase = {
    DEFAULT_TENANT_ID: TENANT_ID,
    ALLOWED_JIT_DOMAIN: 'unsch.edu.pe',
    ROUTE_OWNERSHIP_ENABLED: '1',
    ROUTE_OWNERSHIP: { get: async (k) => kvMap[k] ?? null },
    SESSION_DO: makeSessionDo(),
    LAB_ROOM_DO: makeSessionDo(),
    DOMAIN_EVENTS_QUEUE: { async send() {} },
    ANALYTICS_ENGINE: { writeDataPoint: (p) => ownershipPoints.push(p) },
    INTEGRITY_SVC: {
      async fetch() {
        return new Response(JSON.stringify({ status: 404 }), {
          status: 404,
          headers: { 'X-Strangler-Unhandled': '1' }
        });
      }
    },
    ASSETS_SVC: {
      async fetch() {
        return new Response(JSON.stringify({ status: 500 }), { status: 500 });
      }
    },
    IDENTITY_SVC: {
      async fetch() {
        return Response.json({ items: [] });
      }
    },
    ORIGIN_API_SERVICE: {
      async fetch(req) {
        return Response.json({ ok: true, originPath: new URL(req.url).pathname });
      }
    }
  };

  // Fallback desde worker (404 + X-Strangler-Unhandled: 1) → origin
  const fbWorker = await gateway.fetch(new Request('https://edge/api/v1/integrity/audit-logs'), gwEnvBase, { waitUntil() {} });
  assert.equal(fbWorker.status, 200, 'Fallback Strangler Fig debe resolver en origin');
  assert.equal((await fbWorker.json()).originPath, '/api/v1/integrity/audit-logs');

  // Fallback desde canary 500 → origin + fallback_total
  const fbCanary = await gateway.fetch(new Request('https://edge/api/v1/activos'), gwEnvBase, { waitUntil() {} });
  assert.equal(fbCanary.status, 200, 'Fallback canary 5xx debe resolver en origin');
  assert.equal(fbCanary.headers.get('x-route-mode'), 'canary');
  assert.ok(ownershipPoints.some((p) => p.indexes?.[0] === 'fallback_total'), 'Debe emitir métrica fallback_total');

  // Modo shadow devuelve respuesta primaria de nest
  const shadowWait = [];
  const shadowRes = await gateway.fetch(new Request('https://edge/api/v1/facultades'), gwEnvBase, {
    waitUntil: (p) => shadowWait.push(p)
  });
  assert.equal(shadowRes.status, 200);
  assert.equal(shadowRes.headers.get('x-route-mode'), 'shadow');
  assert.equal(shadowRes.headers.get('x-served-by'), 'nest');
  await Promise.all(shadowWait);

  // KV caído y FORCE_NEST=1 fuerzan nest (limpiando caché de 5s del isolate)
  clearOwnershipCache();
  const kvDownRes = await gateway.fetch(
    new Request('https://edge/api/v1/integrity/audit-logs'),
    { ...gwEnvBase, ROUTE_OWNERSHIP: { get: async () => { throw new Error('kv down'); } } },
    { waitUntil() {} }
  );
  assert.equal(kvDownRes.headers.get('x-served-by'), 'nest');

  const forceNestRes = await gateway.fetch(
    new Request('https://edge/api/v1/integrity/audit-logs'),
    { ...gwEnvBase, FORCE_NEST: '1' },
    { waitUntil() {} }
  );
  assert.equal(forceNestRes.headers.get('x-served-by'), 'nest');

  // 5. Evidencias reales
  const parity = auditRouteParity({ projectRoot, evidenciasDir: options.evidenciasDir });
  if (!parity.ok) {
    throw new Error(`Paridad rota: ${parity.errors.join('; ')}`);
  }
  if (options.finalCutover && parity.verifiedCount < parity.nestCount) {
    throw new Error(
      `Corte final bloqueado: solo ${parity.verifiedCount}/${parity.nestCount} endpoints cuentan con evidencia verificada.`
    );
  }

  return {
    ok: true,
    workersChecked: workerResults.length,
    verifiedCount: parity.verifiedCount,
    totalRoutes: parity.nestCount
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const baseIdx = args.indexOf('--base-url');
  const baseUrl = baseIdx !== -1 ? args[baseIdx + 1] : undefined;
  const finalCutover = args.includes('--final-cutover');

  verifyCutoverReadiness({ baseUrl, finalCutover })
    .then((res) => {
      console.log(
        `✓ Preparación de corte verificada: ${res.workersChecked} Workers /health/ready OK, fallback Strangler Fig OK, ROUTE_OWNERSHIP OK. Evidencias de migración verificadas: ${res.verifiedCount}/${res.totalRoutes}.`
      );
    })
    .catch((err) => {
      console.error(`✗ Falló verificación de corte: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    });
}
