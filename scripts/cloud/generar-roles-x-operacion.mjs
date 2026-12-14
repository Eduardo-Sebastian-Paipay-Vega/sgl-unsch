#!/usr/bin/env node
/**
 * M0-09 — Genera `tests/parity/roles-x-operacion.json` desde `docs/requirements/matriz-rol-operacion.md`
 * (fuente: 6 roles cerrados + anónimo). Cada fila: método, ruta (OpenAPI), RF y los roles permitidos.
 * Regla de la matriz: una operación sin fila se deniega (403). El anónimo solo accede a operaciones públicas.
 *   node scripts/cloud/generar-roles-x-operacion.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const md = fs.readFileSync(path.join(root, 'docs', 'requirements', 'matriz-rol-operacion.md'), 'utf8');
const out = path.join(root, 'tests', 'parity', 'roles-x-operacion.json');
const ROLES = ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO', 'DOCENTE', 'ESTUDIANTE'];

const rows = [];
for (const line of md.split(/\r?\n/)) {
  const m = line.match(/^\|\s*`([A-Z]+)`\s*\|\s*`([^`]+)`\s*\|\s*([^|]*)\|(.*)\|\s*$/);
  if (!m) continue;
  const cells = m[4].split('|').map((c) => c.trim());
  if (cells.length !== 6) continue;
  rows.push({ method: m[1], path: m[2], rf: m[3].trim(), allowed: ROLES.filter((_, i) => cells[i] === '✓') });
}
rows.sort((a, b) => (a.path === b.path ? a.method.localeCompare(b.method) : a.path.localeCompare(b.path)));

const spec = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'api', 'openapi.v1.json'), 'utf8'));
const inSpec = new Set(Object.entries(spec.paths).flatMap(([p, ops]) => Object.keys(ops).map((m) => `${m.toUpperCase()} ${p}`)));
const dataset = {
  generatedFrom: 'docs/requirements/matriz-rol-operacion.md',
  roles: ROLES,
  actors: [...ROLES, 'ANONIMO'],
  rule: 'Sin fila ⇒ 403. El anónimo solo accede a operaciones públicas (sin fila en la matriz y marcadas @Public en NestJS).',
  total: rows.length,
  rowsNotInOpenApi: rows.filter((r) => !inSpec.has(`${r.method} ${r.path}`)).map((r) => `${r.method} ${r.path}`),
  operations: rows
};
const body = JSON.stringify(dataset, null, 2) + '\n';
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8').replace(/\r\n/g, '\n') : '';
  if (cur !== body) {
    console.error('roles-x-operacion.json desactualizado: ejecute node scripts/cloud/generar-roles-x-operacion.mjs');
    process.exit(1);
  }
  console.log(`✓ roles-x-operacion.json al día (${rows.length} operaciones)`);
} else {
  fs.writeFileSync(out, body);
  console.log(`✓ ${rows.length} operaciones → ${path.relative(root, out)} (fuera de OpenAPI: ${dataset.rowsNotInOpenApi.length})`);
}
