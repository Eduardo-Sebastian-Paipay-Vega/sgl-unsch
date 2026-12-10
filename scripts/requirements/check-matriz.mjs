#!/usr/bin/env node
// Verifica la línea base de requisitos (Gate G1, WP-7 de docs/plan/PLAN_CIERRE_F1_REQUISITOS.md).
//
//   node scripts/requirements/check-matriz.mjs          comprueba y falla ante cualquier diferencia
//   node scripts/requirements/check-matriz.mjs --write  regenera docs/requirements/matriz-rf-arquitectura.md
//
// La matriz se genera DESDE las fichas (docs/fase de rfh/fichas_rf) y el mapa de rutas
// (docs/arquitectura/routes-map.json); nunca se edita a mano.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FICHAS = path.join(ROOT, 'docs', 'fase de rfh', 'fichas_rf');
const MATRIZ = path.join(ROOT, 'docs', 'requirements', 'matriz-rf-arquitectura.md');
const CATALOGO_RNF = path.join(ROOT, 'docs', 'requirements', 'catalogo-rnf.md');
const ROUTES = path.join(ROOT, 'docs', 'arquitectura', 'routes-map.json');
const WRITE = process.argv.includes('--write');

const MODULOS = {
  M1: { nombre: 'Identidad, Seguridad y Estructura Organizacional', contrato: 'identity' },
  M2: { nombre: 'Inventario y Activos TI', contrato: 'assets' },
  M3: { nombre: 'Soporte, Mantenimiento, Metrología y SST', contrato: 'support' },
  M4: { nombre: 'Analítica, Reportes y Calidad', contrato: 'analytics' },
  M5: { nombre: 'Seguridad, Integridad y Observabilidad', contrato: 'common' },
  M6: { nombre: 'Gestión Académica de Laboratorios', contrato: 'academic' },
};
const PRIORIDADES = ['Esencial', 'Deseable', 'Opcional'];
const errores = [];
const err = (m) => errores.push(m);
const celda = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

// ---------- 1. Fichas ----------
function leerFicha(file) {
  const t = fs.readFileSync(path.join(FICHAS, file), 'utf8').replace(/\r\n/g, '\n');
  const filas = {};
  for (const l of t.split('\n')) {
    if (!l.startsWith('| ')) continue;
    const c = l.split('|').map((s) => s.trim());
    if (c.length >= 4 && !(c[1] in filas)) filas[c[1]] = c[2];
  }
  const id = file.slice(0, 6);
  const titulo = (t.match(/^# (RF-\d{3}): (.*)$/m) || [])[2]?.trim();
  const [modulo = '', submodulo = ''] = (filas['Módulo / submódulo'] || '').split(' / ');
  const seccion = (n) => (t.split(new RegExp(`^### ${n.replace('.', '\\.')} .*$`, 'm'))[1] || '').split(/^##/m)[0];
  const rnf = [...seccion('6.2').matchAll(/^- (RNF-[A-Z]+-\d{2}): /gm)].map((m) => m[1]);
  const rnfEnTexto = [...t.matchAll(/\bRNF-[A-Z0-9-]+\b/g)].map((m) => m[0]);
  const reglas = [...t.matchAll(/^- \*\*(RN-[A-Z]+-\d+):\*\*/gm)].map((m) => m[1]);
  const traz = {};
  for (const l of seccion('6.3').split('\n')) {
    const c = l.split('|').map((s) => s.trim());
    if (c.length >= 4 && c[1] !== 'Artefacto' && !/^-+$/.test(c[1])) traz[c[1]] = c[2];
  }
  const pruebas = seccion('5.3').split('\n').filter((l) => /^\| test_/.test(l)).map((l) => l.split('|').map((s) => s.trim()));
  return {
    id, titulo, prioridad: filas['Prioridad'], version: filas['Versión'], modulo, submodulo,
    cu: (filas['Caso de uso'] || '').match(/\[(.*?)\]/)?.[1], rnf, rnfEnTexto, reglas, traz, pruebas,
  };
}

const archivos = fs.readdirSync(FICHAS).filter((n) => /^RF-\d{3}\.md$/.test(n)).sort();
const fichas = archivos.map(leerFicha);
if (fichas.length !== 89) err(`Se esperaban 89 fichas y hay ${fichas.length}`);
fichas.forEach((f, i) => {
  const esperado = `RF-${String(i + 1).padStart(3, '0')}`;
  if (f.id !== esperado) err(`Numeración: se esperaba ${esperado} y aparece ${f.id}`);
  if (!f.titulo) err(`${f.id}: sin título`);
  if (!PRIORIDADES.includes(f.prioridad)) err(`${f.id}: prioridad «${f.prioridad}» fuera de ${PRIORIDADES.join('/')}`);
  const m = f.modulo.match(/^(M[1-6]): (.*)$/);
  if (!m) err(`${f.id}: módulo «${f.modulo}» sin prefijo M1–M6`);
  else if (m[2] !== MODULOS[m[1]].nombre) err(`${f.id}: módulo «${f.modulo}» no es el canónico «${m[1]}: ${MODULOS[m[1]].nombre}» (catalogo-modulos.md)`);
  if (!f.cu) err(`${f.id}: sin caso de uso`);
  if (!f.rnf.length) err(`${f.id}: sin RNF en la sección 6.2`);
});
const cuenta = Object.fromEntries(PRIORIDADES.map((p) => [p, fichas.filter((f) => f.prioridad === p).length]));
if (cuenta.Esencial !== 47 || cuenta.Deseable !== 35 || cuenta.Opcional !== 7) {
  err(`Priorización ${cuenta.Esencial}/${cuenta.Deseable}/${cuenta.Opcional} distinta de la línea base 47/35/7: requiere control de cambios`);
}

// Reglas de negocio únicas (C-29)
const duenoRegla = {};
for (const f of fichas) for (const r of new Set(f.reglas)) {
  if (duenoRegla[r]) err(`${r} definida en ${duenoRegla[r]} y en ${f.id} (C-29)`);
  else duenoRegla[r] = f.id;
}

// ---------- 2. Catálogo de RNF ----------
const cat = fs.readFileSync(CATALOGO_RNF, 'utf8').replace(/\r\n/g, '\n');
const rnfCatalogo = {};
for (const bloque of cat.split(/^#### /m).slice(1)) {
  const id = bloque.match(/^(RNF-[A-Z]+-\d{2})/)?.[1];
  const usos = bloque.match(/^\| Fichas \((\d+)\) \| (.*) \|$/m);
  if (!id || !usos) continue;
  rnfCatalogo[id] = { n: +usos[1], fichas: usos[2] === '—' ? [] : usos[2].split(', ').map((x) => `RF-${x}`) };
  for (const campo of ['Métrica', 'Umbral por defecto', 'Entorno de medición', 'Método de verificación']) {
    if (!new RegExp(`^\\| ${campo} \\| .+ \\|$`, 'm').test(bloque)) err(`catalogo-rnf.md: ${id} sin «${campo}»`);
  }
}
const usoReal = {};
for (const f of fichas) {
  for (const r of f.rnfEnTexto) if (!rnfCatalogo[r]) err(`${f.id}: ${r} no existe en catalogo-rnf.md`);
  for (const r of new Set(f.rnf)) (usoReal[r] ??= []).push(f.id);
}
for (const [id, v] of Object.entries(rnfCatalogo)) {
  const real = usoReal[id] || [];
  if (v.n !== v.fichas.length || real.join() !== v.fichas.join()) {
    err(`catalogo-rnf.md: ${id} declara las fichas [${v.fichas.map((x) => x.slice(3)).join(', ')}] y la sección 6.2 la citan [${real.map((x) => x.slice(3)).join(', ')}]`);
  }
}

// ---------- 3. Matriz ----------
const mapa = JSON.parse(fs.readFileSync(ROUTES, 'utf8'));
const porRf = (lista) => (id) => lista.filter((x) => (x.rf || []).includes(id));
const rutasDe = porRf(mapa.frontendRoutes);
const endpointsDe = porRf(mapa.backendEndpoints);
const wsDe = porRf(mapa.websockets || []);
const estado = (s) => (s === 'IMPLEMENTED' ? '' : ` _(${(s || '?').toLowerCase()})_`);

let md = `# SGL-UNSCH — Matriz de trazabilidad RF → arquitectura

**Identificador:** SGL-UNSCH-TRZ-2026-001
**Versión:** 2.0.0
**Paquete de trabajo:** WP-7 de [\`PLAN_CIERRE_F1_REQUISITOS.md\`](../plan/PLAN_CIERRE_F1_REQUISITOS.md) (tarea F1-08)
**Reemplaza a:** la versión 1.0.0 (25-oct-2026), cuyos nombres de RF no coincidían con las fichas desde RF-003.

> [!IMPORTANT]
> Archivo **generado**: no se edita a mano. Se regenera con \`node scripts/requirements/check-matriz.mjs --write\`; el mismo script sin \`--write\` falla si la matriz no coincide con las fichas (se ejecuta en CI).

## Fuentes

| Columna | Fuente |
|---|---|
| RF, nombre, prioridad, versión, módulo, submódulo, CU | Ficha RF v2.0 (sección 1) en [\`docs/fase de rfh/fichas_rf/\`](../fase%20de%20rfh/fichas_rf/) |
| Ruta web, endpoint, WebSocket | [\`docs/arquitectura/routes-map.json\`](../arquitectura/routes-map.json); entre paréntesis, el estado si no es IMPLEMENTED |
| Tabla | Ficha, sección 6.3 «Modelo de datos» |
| Contrato | Módulo de [\`packages/contracts/src/\`](../../packages/contracts/src/) que corresponde al módulo; los DTO concretos se fijan en el SDD del módulo |
| RNF | Ficha, sección 6.2, contra [\`catalogo-rnf.md\`](catalogo-rnf.md) |
| Prueba | Ficha, sección 5.3 (caso y resultado) |

## Resumen

| Módulo | Esencial | Deseable | Opcional | Con ruta web | Con endpoint o WebSocket |
|---|---:|---:|---:|---:|---:|
`;
for (const [k, v] of Object.entries(MODULOS)) {
  const fm = fichas.filter((f) => f.modulo.startsWith(k + ':'));
  const n = (p) => fm.filter((f) => f.prioridad === p).length;
  md += `| ${k} ${v.nombre} | ${n('Esencial')} | ${n('Deseable')} | ${n('Opcional')} | ${fm.filter((f) => rutasDe(f.id).length).length} | ${fm.filter((f) => endpointsDe(f.id).length + wsDe(f.id).length).length} |\n`;
}
md += `| **Total** | **${cuenta.Esencial}** | **${cuenta.Deseable}** | **${cuenta.Opcional}** | **${fichas.filter((f) => rutasDe(f.id).length).length}** | **${fichas.filter((f) => endpointsDe(f.id).length + wsDe(f.id).length).length}** |\n`;

md += `\n## Matriz\n\n| RF | Nombre | Prioridad | Versión | Módulo / submódulo | CU | Ruta web | Endpoint / WebSocket | Tabla | Contrato | RNF | Prueba |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
for (const f of fichas) {
  const k = f.modulo.slice(0, 2);
  const rutas = rutasDe(f.id).map((r) => `\`${r.path}\`${estado(r.status)}`).join('<br>') || '—';
  const eps = [
    ...endpointsDe(f.id).map((e) => `\`${e.method} ${e.path}\`${estado(e.status)}`),
    ...wsDe(f.id).map((w) => `\`WS ${w.path}\`${estado(w.status)}`),
  ].join('<br>') || '—';
  const prueba = f.pruebas.length ? f.pruebas.map((p) => `${p[1]} (${p[4]})`).join('<br>') : celda(f.traz['Pruebas'] || '—');
  md += `| [${f.id}](../fase%20de%20rfh/fichas_rf/${f.id}.md) | ${celda(f.titulo)} | ${f.prioridad === 'Esencial' ? '**Esencial**' : f.prioridad} | ${f.version} | ${k} / ${celda(f.submodulo)} | ${f.cu} | ${rutas} | ${eps} | ${celda(f.traz['Modelo de datos'] || '—')} | \`contracts/src/${MODULOS[k]?.contrato}\` | ${[...new Set(f.rnf)].join(', ')} | ${prueba} |\n`;
}

if (WRITE) {
  fs.writeFileSync(MATRIZ, md);
  console.log(`Matriz regenerada: ${path.relative(ROOT, MATRIZ)} (${fichas.length} RF)`);
} else {
  const actual = fs.existsSync(MATRIZ) ? fs.readFileSync(MATRIZ, 'utf8').replace(/\r\n/g, '\n') : '';
  if (actual !== md) err('matriz-rf-arquitectura.md no coincide con las fichas: ejecuta «node scripts/requirements/check-matriz.mjs --write» y revisa el diff');
}

if (errores.length) {
  console.error(`✗ ${errores.length} problema(s) en la línea base de requisitos:\n  - ${errores.join('\n  - ')}`);
  process.exit(1);
}
console.log(`✓ Línea base coherente: ${fichas.length} fichas (${cuenta.Esencial}/${cuenta.Deseable}/${cuenta.Opcional}), 6 módulos canónicos, ${Object.keys(duenoRegla).length} reglas únicas, ${Object.keys(rnfCatalogo).length} RNF del catálogo, matriz al día.`);
