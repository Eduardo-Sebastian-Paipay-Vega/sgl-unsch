#!/usr/bin/env node
/**
 * Valida el empaquetado `wrangler deploy --dry-run` de cada Worker Cloudflare en un directorio
 * temporal aislado sin modificar archivos del repositorio (M1-09 / E0-06).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const WORKER_CONFIGS = [
  'infra/cloudflare/edge-gateway/wrangler.jsonc',
  'infra/cloudflare/workers/identity/wrangler.jsonc',
  'infra/cloudflare/workers/assets/wrangler.jsonc',
  'infra/cloudflare/workers/support/wrangler.jsonc',
  'infra/cloudflare/workers/analytics/wrangler.jsonc',
  'infra/cloudflare/workers/academic/wrangler.jsonc',
  'infra/cloudflare/workers/integrity/wrangler.jsonc',
  'infra/cloudflare/workflows/wrangler.jsonc',
  'infra/cloudflare/workers/notifications/wrangler.jsonc',
  'infra/cloudflare/workers/evidence-pdf/wrangler.jsonc'
];

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sgl-wrangler-dryrun-'));

try {
  for (const cfg of WORKER_CONFIGS) {
    const outDir = path.join(tmpRoot, cfg.replace(/[\\/]/g, '_'));
    fs.mkdirSync(outDir, { recursive: true });
    console.log(`→ wrangler deploy --dry-run (${cfg})`);
    const res = spawnSync(
      'pnpm',
      ['exec', 'wrangler', 'deploy', '--dry-run', '--outdir', outDir, '--config', cfg],
      {
        cwd: root,
        stdio: 'inherit',
        env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
        shell: process.platform === 'win32'
      }
    );
    if (res.status !== 0) {
      throw new Error(`Falló wrangler deploy --dry-run para ${cfg}`);
    }
  }
  console.log(`\n✓ ${WORKER_CONFIGS.length}/${WORKER_CONFIGS.length} Workers validados con wrangler deploy --dry-run.`);
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
