/**
 * Verificador de preparación para el corte final (IMP-22):
 * comprueba que todos los artefactos Cloudflare, RLS, k6 y topología sin monolito existan.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

const missing = REQUIRED_PATHS.filter((rel) => !fs.existsSync(path.join(root, rel)));
if (missing.length > 0) {
  console.error(`✗ Faltan artefactos para el corte final: ${missing.join(', ')}`);
  process.exit(1);
}

const cutoverCompose = fs.readFileSync(path.join(root, 'infra', 'docker', 'docker-compose.cloud-cutover.yml'), 'utf8');
if (/^\s*sgl-api\s*:/m.test(cutoverCompose) || /^\s*sgl-redis\s*:/m.test(cutoverCompose)) {
  console.error('✗ docker-compose.cloud-cutover.yml no debe incluir los servicios retirados sgl-api ni sgl-redis');
  process.exit(1);
}

console.log(
  `✓ Preparación de corte final verificada (${REQUIRED_PATHS.length} artefactos completos, sin sgl-api ni sgl-redis en la topología final).`
);
