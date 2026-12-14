#!/usr/bin/env node
/**
 * Genera `infra/cloudflare/edge-gateway/src/route-table.generated.ts` desde el snapshot congelado
 * `docs/api/openapi.v1.json` (169 operaciones). `--check` falla si el archivo está desactualizado.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const spec = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'api', 'openapi.v1.json'), 'utf8'));
const out = path.join(root, 'infra', 'cloudflare', 'edge-gateway', 'src', 'route-table.generated.ts');

const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head'];
const rows = [];
for (const [p, ops] of Object.entries(spec.paths)) {
  for (const m of METHODS) if (ops[m]) rows.push([m.toUpperCase(), p]);
}
rows.sort((a, b) => (a[1] === b[1] ? a[0].localeCompare(b[0]) : a[1].localeCompare(b[1])));

const body = `// GENERADO por scripts/cloud/generar-tabla-rutas.mjs desde docs/api/openapi.v1.json. No editar a mano.
export const ROUTE_TABLE: ReadonlyArray<readonly [method: string, pattern: string]> = ${JSON.stringify(rows, null, 2)};
`;

if (process.argv.includes('--check')) {
  const current = fs.existsSync(out) ? fs.readFileSync(out, 'utf8').replace(/\r\n/g, '\n') : '';
  if (current !== body) {
    console.error('route-table.generated.ts desactualizado: ejecute node scripts/cloud/generar-tabla-rutas.mjs');
    process.exit(1);
  }
  console.log(`✓ route-table.generated.ts al día (${rows.length} operaciones)`);
} else {
  fs.writeFileSync(out, body);
  console.log(`✓ ${rows.length} operaciones → ${path.relative(root, out)}`);
}
