#!/usr/bin/env node
/**
 * Genera src/shared/prime/theme/unsch-lara.css combinando:
 *  - Modo Claro (:root): lara-light-blue adaptado a identidad UNSCH (#4F000B)
 *  - Modo Oscuro (html.dark): lara-dark-blue adaptado a identidad UNSCH (#8B1E28 + superficies #0A0A0B/#111113)
 *
 * Uso (desde apps/web):  node scripts/build-prime-theme.mjs
 * Volver a ejecutarlo tras actualizar primereact.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const postcss = require('postcss');
const here = dirname(fileURLToPath(import.meta.url));
const lightSource = require.resolve('primereact/resources/themes/lara-light-blue/theme.css');
const darkSource = require.resolve('primereact/resources/themes/lara-dark-blue/theme.css');
const target = resolve(here, '../src/shared/prime/theme/unsch-lara.css');
const { version } = require('primereact/package.json');

const FONT_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/** [patrón, reemplazo, mínimo de apariciones esperadas] */
const lightReplacements = [
  [/#3b82f6/gi, '#4F000B', 50],
  [/#2563eb/gi, '#3A0008', 1],
  [/#1d4ed8/gi, '#3A0008', 50],
  [/#bfdbfe/gi, '#E3C4C4', 50],
  [/#eff6ff/gi, '#F7EBEB', 20],
  [/rgba\(59, ?130, ?246,/gi, 'rgba(79, 0, 11,', 10],
  [/"Inter var", sans-serif/g, FONT_STACK, 2]
];

const darkReplacements = [
  // Texto sobre botones/badges/tags primarios: blanco AAA en lugar de #030712
  [/#030712/gi, '#FAFAFA', 10],
  // Escala primaria guinda dark UNSCH
  [/#60a5fa/gi, '#8B1E28', 1],
  [/#93c5fd/gi, '#A82834', 1],
  [/#bfdbfe/gi, '#6E161F', 1],
  [/#3b82f6/gi, '#8B1E28', 0],
  [/#2563eb/gi, '#6E161F', 0],
  [/#1d4ed8/gi, '#6E161F', 0],
  [/rgba\(96, ?165, ?250,/gi, 'rgba(168, 40, 52,', 1],
  [/rgba\(59, ?130, ?246,/gi, 'rgba(139, 30, 40,', 0],
  [/rgba\(147, ?197, ?253,/gi, 'rgba(168, 40, 52,', 0],
  // Superficies dark armonizadas con #0A0A0B / #111113 / #18181B / #27272A
  [/#111827/gi, '#0A0A0B', 1],
  [/#1f2937/gi, '#111113', 1],
  [/#374151/gi, '#18181B', 1],
  [/#424b57/gi, '#27272A', 1],
  [/#4b5563/gi, '#27272A', 0],
  [/"Inter var", sans-serif/g, FONT_STACK, 2]
];

function transformCss(sourcePath, replacements, label) {
  let css = readFileSync(sourcePath, 'utf8');
  css = css.replace(/@font-face\s*\{[^}]*\}\s*/g, '');

  for (const [pattern, value, min] of replacements) {
    const count = (css.match(pattern) || []).length;
    if (count < min) {
      throw new Error(
        `[${label}] Patrón ${pattern} encontrado ${count} veces (mínimo ${min}). ¿Cambió el tema base?`
      );
    }
    css = css.replace(pattern, value);
  }
  return css;
}

function scopeSelectorToDark(selector) {
  const trimmed = selector.trim();
  if (trimmed === ':root') return 'html.dark';
  if (/^html\b/.test(trimmed)) {
    return trimmed.replace(/^html\b/, 'html.dark');
  }
  return `html.dark ${trimmed}`;
}

const lightCss = transformCss(lightSource, lightReplacements, 'lara-light-blue');
const rawDarkCss = transformCss(darkSource, darkReplacements, 'lara-dark-blue');

const darkRoot = postcss.parse(rawDarkCss);
darkRoot.walkAtRules('keyframes', (atRule) => {
  atRule.remove();
});
darkRoot.walkRules((rule) => {
  if (rule.parent && rule.parent.type === 'atrule' && rule.parent.name === 'keyframes') {
    return;
  }
  rule.selectors = rule.selectors.map(scopeSelectorToDark);
});

const darkScopedCss = darkRoot.toString();

const header = `/* ==========================================================================
   unsch-lara.css — Tema PrimeReact ${version} (Lara Claro + Oscuro UNSCH)
   GENERADO por apps/web/scripts/build-prime-theme.mjs. No editar a mano.
   Fuente de verdad: docs/design/IDENTIDAD_VISUAL.md §9
   ========================================================================== */
`;

const output = `${header}${lightCss}\n\n/* === Dark Mode (html.dark) === */\n${darkScopedCss}\n`;

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, output);
console.log(
  `unsch-lara.css generado (${output.length} bytes: light + html.dark) desde primereact ${version}`
);
