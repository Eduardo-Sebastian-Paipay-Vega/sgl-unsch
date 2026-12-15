#!/usr/bin/env node
/**
 * Genera `infra/cloudflare/edge-gateway/src/route-table.generated.ts` desde el snapshot congelado
 * `docs/api/openapi.v1.json` (169 operaciones) y `ANEXO_A_MATRIZ_PARIDAD_RUTAS.md` (dueño por ruta y
 * estado Worker). `--check` falla si el archivo está desactualizado.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const spec = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'api', 'openapi.v1.json'), 'utf8'));
const anexoMd = fs.readFileSync(
  path.join(root, 'docs', 'architecture', 'cloud-evolution', 'ANEXO_A_MATRIZ_PARIDAD_RUTAS.md'),
  'utf8'
);
const out = path.join(root, 'infra', 'cloudflare', 'edge-gateway', 'src', 'route-table.generated.ts');

function toOpenApiPattern(anexoPath) {
  return anexoPath.replace(/:([a-zA-Z0-9_]+)/g, '{$1}');
}

function parseAnexoCatalog(md) {
  const map = new Map();
  const rowRe = /^\|\s*(\d+)\s*\|\s*(GET|POST|PATCH|PUT|DELETE)\s*\|\s*`([^`]+)`\s*\|\s*([^|]+?)\s*\|\s*(S|M|L|XL)\s*\|\s*(O[1-6])\s*\|/;
  const sectionRe = /^###\s+M\d+\s+·\s+([a-z-]+)\s+—.*?→\s+Worker\s+`([a-z-]+)`/i;
  let currentWorker = null;
  for (const line of md.split(/\r?\n/)) {
    const sec = line.match(sectionRe);
    if (sec) {
      currentWorker = sec[2];
      continue;
    }
    const m = line.match(rowRe);
    if (!m) continue;
    const method = m[2].toUpperCase();
    const pattern = toOpenApiPattern(m[3]);
    const status = m[4].trim();
    const owner = status === 'Edge Gateway (R2)' ? 'edge' : currentWorker;
    const workerImplemented = status === 'Worker' || status === 'Worker (simplificado)' || status === 'Migrado';
    map.set(`${method} ${pattern}`, { owner, workerImplemented });
  }
  return map;
}

const anexoCatalog = parseAnexoCatalog(anexoMd);
const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head'];
const rows = [];
const catalogRows = [];

for (const [p, ops] of Object.entries(spec.paths)) {
  for (const m of METHODS) {
    if (!ops[m]) continue;
    const method = m.toUpperCase();
    rows.push([method, p]);
    const meta = anexoCatalog.get(`${method} ${p}`);
    if (!meta || !meta.owner) {
      throw new Error(`Falta propietario en Anexo A para ${method} ${p}`);
    }
    catalogRows.push([method, p, meta.owner, meta.workerImplemented]);
  }
}

rows.sort((a, b) => (a[1] === b[1] ? a[0].localeCompare(b[0]) : a[1].localeCompare(b[1])));
catalogRows.sort((a, b) => (a[1] === b[1] ? a[0].localeCompare(b[0]) : a[1].localeCompare(b[1])));

const body = `// GENERADO por scripts/cloud/generar-tabla-rutas.mjs desde docs/api/openapi.v1.json y ANEXO_A_MATRIZ_PARIDAD_RUTAS.md. No editar a mano.
export type CatalogOwner = 'identity' | 'assets' | 'support' | 'analytics' | 'integrity' | 'academic' | 'edge';

export const ROUTE_TABLE: ReadonlyArray<readonly [method: string, pattern: string]> = ${JSON.stringify(rows, null, 2)};

export const ROUTE_CATALOG: ReadonlyArray<readonly [method: string, pattern: string, owner: CatalogOwner, workerImplemented: boolean]> = ${JSON.stringify(catalogRows, null, 2)};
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
