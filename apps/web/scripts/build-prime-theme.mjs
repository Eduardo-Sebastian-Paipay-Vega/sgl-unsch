#!/usr/bin/env node
/**
 * Genera src/shared/prime/theme/unsch-lara.css a partir de lara-light-blue
 * (PrimeReact 10.9.9), sustituyendo la familia azul por la identidad borgoña
 * definida en docs/design/IDENTIDAD_VISUAL.md §9.
 *
 * Uso (desde apps/web):  node scripts/build-prime-theme.mjs
 * Volver a ejecutarlo tras actualizar primereact.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const source = require.resolve('primereact/resources/themes/lara-light-blue/theme.css');
const target = resolve(here, '../src/shared/prime/theme/unsch-lara.css');
const { version } = require('primereact/package.json');

/** [patrón, reemplazo, mínimo de apariciones esperadas] */
const replacements = [
  // Color primario y su escala de interacción
  [/#3b82f6/gi, '#4F000B', 50],   // --primary-color, fondos/bordes primarios
  [/#2563eb/gi, '#3A0008', 1],    // hover primario
  [/#1d4ed8/gi, '#3A0008', 50],   // active primario y --highlight-text-color
  [/#bfdbfe/gi, '#E3C4C4', 50],   // --focus-ring
  [/#eff6ff/gi, '#F7EBEB', 20],   // --highlight-bg
  [/rgba\(59, ?130, ?246,/gi, 'rgba(79, 0, 11,', 10], // transparencias del primario
  // Tipografía: el tema Prime usa la pila del sistema (§6.1)
  [
    /"Inter var", sans-serif/g,
    'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    2
  ]
];

let css = readFileSync(source, 'utf8');

// Las @font-face de Inter apuntan a ./fonts relativo al paquete; no se usan.
css = css.replace(/@font-face\s*\{[^}]*\}\s*/g, '');

for (const [pattern, value, min] of replacements) {
  const count = (css.match(pattern) || []).length;
  if (count < min) {
    throw new Error(`Patrón ${pattern} encontrado ${count} veces (mínimo ${min}). ¿Cambió lara-light-blue?`);
  }
  css = css.replace(pattern, value);
}

const header = `/* ==========================================================================
   unsch-lara.css — Tema PrimeReact ${version} (Lara adaptado a identidad UNSCH)
   GENERADO por apps/web/scripts/build-prime-theme.mjs. No editar a mano.
   Fuente de verdad: docs/design/IDENTIDAD_VISUAL.md §9
   ========================================================================== */
`;

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, header + css);
console.log(`unsch-lara.css generado (${css.length} bytes) desde primereact ${version}`);
