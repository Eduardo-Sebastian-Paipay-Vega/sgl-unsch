#!/usr/bin/env node
/**
 * Agregador y panel de observabilidad por ruta y modo (M1-08 / E0-06).
 *
 * Consume puntos de `ANALYTICS_ENGINE` (o consulta la API SQL de Cloudflare Analytics Engine
 * cuando se configuran `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`) y calcula por cada
 * `(routeKey, routeMode, servedBy)`: total, p50, p95, p99, 4xx, 5xx y fallbacks.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

export function buildObservabilityPanel(dataPoints) {
  const groups = new Map();
  const shadowDiffs = new Map();
  const fallbackEvents = new Map();

  for (const pt of dataPoints) {
    const idx0 = pt.indexes?.[0] ?? '';
    if (idx0 === 'paridad_diff_total') {
      const routeKey = pt.blobs?.[0] ?? 'unknown';
      shadowDiffs.set(routeKey, (shadowDiffs.get(routeKey) ?? 0) + (pt.doubles?.[0] ?? 1));
      continue;
    }
    if (idx0 === 'fallback_total') {
      const routeKey = pt.blobs?.[0] ?? 'unknown';
      fallbackEvents.set(routeKey, (fallbackEvents.get(routeKey) ?? 0) + (pt.doubles?.[0] ?? 1));
      continue;
    }

    const blobs = pt.blobs ?? [];
    const doubles = pt.doubles ?? [];
    if (blobs[0] !== 'edge-gateway') continue;

    const routeKey = blobs[4] || `${blobs[1] ?? 'GET'} ${blobs[2] ?? '/'}`;
    const servedBy = blobs[5] || 'unknown';
    const routeMode = blobs[6] || 'unknown';
    const status = Number(doubles[0] ?? 200);
    const durationMs = Number(doubles[1] ?? 0);
    const is5xx = Number(doubles[2] ?? (status >= 500 ? 1 : 0));
    const isFallback = Number(doubles[3] ?? 0);
    const is4xx = Number(doubles[4] ?? (status >= 400 && status < 500 ? 1 : 0));

    const groupKey = `${routeKey}::${routeMode}::${servedBy}`;
    let g = groups.get(groupKey);
    if (!g) {
      g = { routeKey, routeMode, servedBy, durations: [], total: 0, errors4xx: 0, errors5xx: 0, fallbacks: 0 };
      groups.set(groupKey, g);
    }
    g.total += 1;
    g.durations.push(durationMs);
    g.errors4xx += is4xx;
    g.errors5xx += is5xx;
    g.fallbacks += isFallback;
  }

  const rows = [];
  for (const g of groups.values()) {
    const sorted = [...g.durations].sort((a, b) => a - b);
    rows.push({
      routeKey: g.routeKey,
      routeMode: g.routeMode,
      servedBy: g.servedBy,
      total: g.total,
      p50Ms: percentile(sorted, 50),
      p95Ms: percentile(sorted, 95),
      p99Ms: percentile(sorted, 99),
      errors4xx: g.errors4xx,
      errors5xx: g.errors5xx,
      fallbacks: g.fallbacks + (fallbackEvents.get(g.routeKey) ?? 0),
      shadowDiffs: shadowDiffs.get(g.routeKey) ?? 0
    });
  }

  rows.sort((a, b) => b.errors5xx - a.errors5xx || b.p95Ms - a.p95Ms || a.routeKey.localeCompare(b.routeKey));
  return rows;
}

export function formatPanelMarkdown(rows) {
  const header = [
    '| Ruta | Modo | Servido por | Total | p50 (ms) | p95 (ms) | p99 (ms) | 4xx | 5xx | Fallbacks | Diffs shadow |',
    '| :-- | :-: | :-: | --: | --: | --: | --: | --: | --: | --: | --: |'
  ];
  const body = rows.map(
    (r) =>
      `| \`${r.routeKey}\` | \`${r.routeMode}\` | \`${r.servedBy}\` | ${r.total} | ${r.p50Ms} | ${r.p95Ms} | ${r.p99Ms} | ${r.errors4xx} | ${r.errors5xx} | ${r.fallbacks} | ${r.shadowDiffs} |`
  );
  return [...header, ...body].join('\n');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const inputIdx = process.argv.indexOf('--input');
  if (inputIdx !== -1 && process.argv[inputIdx + 1]) {
    const raw = JSON.parse(fs.readFileSync(path.resolve(process.argv[inputIdx + 1]), 'utf8'));
    const rows = buildObservabilityPanel(Array.isArray(raw) ? raw : []);
    console.log(formatPanelMarkdown(rows));
  } else {
    console.log('Uso: node scripts/cloud/panel-observabilidad.mjs --input <data-points.json>');
    console.log('Consultas SQL de producción en: infra/cloudflare/observability/analytics-engine-queries.sql');
  }
}
