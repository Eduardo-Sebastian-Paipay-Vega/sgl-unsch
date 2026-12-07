/**
 * Genera docs/requirements/matriz-rol-operacion.md desde docs/arquitectura/routes-map.json.
 *
 *   node scripts/requirements/build-matriz-roles.mjs           comprueba que el documento está al día
 *   node scripts/requirements/build-matriz-roles.mjs --write   lo regenera
 *
 * La matriz es la que exige RN-SEG-24 (RF-002): una operación sin fila se deniega.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const mapFile = path.join(root, 'docs', 'arquitectura', 'routes-map.json');
const outFile = path.join(root, 'docs', 'requirements', 'matriz-rol-operacion.md');
const ROLES = ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO', 'DOCENTE', 'ESTUDIANTE'];
const SHORT = {
  ADMIN: 'ADM',
  RESPONSABLE_FACULTAD: 'R.FAC',
  RESPONSABLE_LAB: 'R.LAB',
  TECNICO: 'TEC',
  DOCENTE: 'DOC',
  ESTUDIANTE: 'EST'
};
const MODULE_BY_DIR = {
  identity: 'M1 Identidad, Seguridad y Estructura Organizacional',
  assets: 'M2 Inventario y Activos TI',
  support: 'M3 Soporte, Mantenimiento, Metrología y SST',
  analytics: 'M4 Analítica, Reportes y Calidad',
  integrity: 'M5 Seguridad, Integridad y Observabilidad',
  health: 'M5 Seguridad, Integridad y Observabilidad',
  academic: 'M6 Gestión Académica de Laboratorios',
};

const map = JSON.parse(fs.readFileSync(mapFile, 'utf8'));

// Módulo de cada RF según su ficha (fuente canónica, catalogo-modulos.md).
const fichasDir = path.join(root, 'docs', 'fase de rfh', 'fichas_rf');
const MODULE_NAME = Object.fromEntries(Object.values(MODULE_BY_DIR).map((n) => [n.slice(0, 2), n]));
const moduleByRf = {};
for (const file of fs.readdirSync(fichasDir).filter((f) => /^RF-\d{3}\.md$/.test(f))) {
  const m = fs.readFileSync(path.join(fichasDir, file), 'utf8').match(/^\| Módulo \/ submódulo \| (M\d)/m);
  if (m) moduleByRf[file.slice(0, 6)] = MODULE_NAME[m[1]];
}

function moduleOf(e) {
  const fromRf = e.rf.map((rf) => moduleByRf[rf]).find(Boolean);
  if (fromRf) return fromRf;
  const dir = (e.file || '').match(/modules\/([a-z]+)\//)?.[1];
  return MODULE_BY_DIR[dir] || 'Transversal';
}

const groups = new Map();
const especiales = [];
for (const e of map.backendEndpoints) {
  if (e.status === 'DEPRECATED' || e.replacedBy) continue;
  const roles = e.permissions || [];
  if (!roles.some((r) => ROLES.includes(r))) {
    especiales.push(e);
    continue;
  }
  const mod = moduleOf(e);
  if (!groups.has(mod)) groups.set(mod, []);
  groups.get(mod).push(e);
}

const row = (e) => {
  const marks = ROLES.map((r) => (e.permissions.includes(r) ? '✓' : '')).join(' | ');
  return `| \`${e.method}\` | \`${e.path}\` | ${e.rf.join(', ') || '—'} | ${marks} |`;
};

let out = `# Matriz rol × operación — SGL-UNSCH

**Generado** desde [\`routes-map.json\`](../arquitectura/routes-map.json) con \`node scripts/requirements/build-matriz-roles.mjs --write\`. No se edita a mano: se cambian los permisos del mapa de rutas y se regenera.
**Base:** decisión P-03, opción (b), **aprobada** el 06-dic-2026 ([\`decisiones-negocio.md\`](decisiones-negocio.md)); RN-SEG-24 de [RF-002](../fase%20de%20rfh/fichas_rf/RF-002.md).

Reglas:
1. Existen 6 roles en el MVP: ${ROLES.map((r) => `\`${r}\``).join(', ')}. Docentes y estudiantes acceden por auto-registro automático (JIT) con correo \`@unsch.edu.pe\`.
2. Una operación sin fila en esta matriz se deniega (HTTP 403).
3. El rol habilita la operación; el **ámbito** (facultad, escuela o laboratorio asignado, RN-SEG-06 y RN-SEG-07) la restringe después. \`ADMIN\` tiene ámbito global.
4. Algunas reglas de etapa afinan la matriz dentro de una misma ruta (por ejemplo, RN-ACT-64 en las bajas de RF-043).

Columnas: ${ROLES.map((r) => `${SHORT[r]} = \`${r}\``).join(' · ')}.
`;

for (const mod of [...groups.keys()].sort()) {
  const list = groups.get(mod).sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
  out += `\n## ${mod}\n\n| Método | Ruta | RF | ${ROLES.map((r) => SHORT[r]).join(' | ')} |\n|---|---|---|${ROLES.map(() => ':-:').join('|')}|\n`;
  out += list.map(row).join('\n') + '\n';
}

out += `\n## Operaciones sin rol de usuario\n\n| Método | Ruta | RF | Acceso |\n|---|---|---|---|\n`;
out += especiales
  .sort((a, b) => a.path.localeCompare(b.path))
  .map((e) => `| \`${e.method}\` | \`${e.path}\` | ${e.rf.join(', ') || '—'} | ${e.auth === 'public' || e.permissions.length === 0 || e.permissions.includes('publico') ? 'Pública' : e.permissions.join(', ')} |`)
  .join('\n') + '\n';

const counts = ROLES.map((r) => `${SHORT[r]} ${[...groups.values()].flat().filter((e) => e.permissions.includes(r)).length}`).join(' · ');
out += `\n**Totales:** ${[...groups.values()].flat().length} operaciones con rol (${counts}); ${especiales.length} sin rol de usuario.\n`;

const current = fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8').replace(/\r\n/g, '\n') : '';
if (process.argv.includes('--write')) {
  fs.writeFileSync(outFile, out);
  console.log(`Matriz rol × operación escrita: ${path.relative(root, outFile)}`);
} else if (current !== out) {
  console.error('✗ matriz-rol-operacion.md no coincide con routes-map.json: ejecute con --write');
  process.exit(1);
} else {
  console.log('✓ Matriz rol × operación al día');
}
