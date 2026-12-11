/**
 * HTML autocontenido del dossier de acreditación (RF-087). Sin scripts, sin imágenes ni fuentes
 * remotas: el navegador de Browser Rendering no necesita (ni debe tener) salida a internet.
 */

const MAX_ROWS = 500;
const MAX_DEPTH = 3;

export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function label(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function scalar(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  return esc(v);
}

function renderValue(v: unknown, depth: number): string {
  if (Array.isArray(v)) {
    if (v.length === 0) return '<p class="empty">Sin registros.</p>';
    const rows = v.slice(0, MAX_ROWS);
    const more = v.length > rows.length ? `<p class="empty">Se muestran ${rows.length} de ${v.length} registros; el resto está en el manifiesto JSON.</p>` : '';
    if (rows.every(isRecord)) {
      const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((c) => rows.some((r) => !isRecord(r[c]) && !Array.isArray(r[c])));
      return `<table><thead><tr>${cols.map((c) => `<th>${esc(label(c))}</th>`).join('')}</tr></thead><tbody>${rows
        .map((r) => `<tr>${cols.map((c) => `<td>${scalar((r as Record<string, unknown>)[c])}</td>`).join('')}</tr>`)
        .join('')}</tbody></table>${more}`;
    }
    return `<ul>${rows.map((x) => `<li>${scalar(x)}</li>`).join('')}</ul>${more}`;
  }
  if (isRecord(v)) {
    if (depth >= MAX_DEPTH) return `<p class="empty">Detalle disponible en el manifiesto JSON.</p>`;
    const entries = Object.entries(v);
    if (entries.length === 0) return '<p class="empty">Sin datos.</p>';
    return entries
      .map(([k, val]) =>
        isRecord(val) || Array.isArray(val)
          ? `<h${Math.min(6, depth + 3)}>${esc(label(k))}</h${Math.min(6, depth + 3)}>${renderValue(val, depth + 1)}`
          : `<div class="kv"><span class="k">${esc(label(k))}</span><span class="v">${scalar(val)}</span></div>`
      )
      .join('');
  }
  return `<p>${scalar(v)}</p>`;
}

const SECTION_TITLES: Record<string, string> = {
  inventory: 'Inventario de activos',
  maintenance: 'Mantenimiento y metrología',
  sst: 'Seguridad y salud en el trabajo (SST)'
};

export function renderDossierHtml(manifest: Record<string, unknown>): string {
  const secciones = isRecord(manifest.secciones) ? manifest.secciones : {};
  const body = Object.entries(secciones)
    .map(([k, v]) => `<section><h2>${esc(SECTION_TITLES[k] ?? label(k))}</h2>${renderValue(v, 0)}</section>`)
    .join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Dossier de acreditación ${esc(manifest.periodoAcademico)}</title>
<style>
@page{size:A4;margin:18mm 14mm}
body{font-family:Arial,Helvetica,sans-serif;font-size:10.5pt;color:#1d1d1d}
header{border-bottom:3px solid #4F000B;padding-bottom:8px;margin-bottom:14px}
h1{color:#4F000B;font-size:19pt;margin:0 0 4px}h2{color:#4F000B;font-size:14pt;border-bottom:1px solid #AF8846;padding-bottom:3px;margin-top:20px}
h3,h4,h5,h6{color:#7A1E30;margin:12px 0 4px}
table{width:100%;border-collapse:collapse;margin:6px 0;font-size:9pt}th{background:#4F000B;color:#fff;text-align:left}
th,td{border:1px solid #ccc;padding:3px 5px;vertical-align:top}tr:nth-child(even) td{background:#FAF7F3}tr{break-inside:avoid}
section{break-inside:auto}.kv{display:flex;gap:8px;padding:2px 0;border-bottom:1px dotted #ddd}.k{width:38%;color:#555}.v{font-weight:bold}
.meta{font-size:9pt;color:#555}.empty{color:#777;font-style:italic}
</style></head><body>
<header><h1>Dossier de acreditación SUNEDU / ICACIT</h1>
<div class="meta">Periodo académico: <strong>${esc(manifest.periodoAcademico)}</strong> · Dossier: ${esc(manifest.dossierId)} · Generado: ${esc(manifest.generadoEn)}</div>
<div class="meta">Universidad Nacional de San Cristóbal de Huamanga · Sistema de Gestión Integral de Laboratorios (SGL-UNSCH)</div></header>
${body || '<p class="empty">El manifiesto no contiene secciones.</p>'}
</body></html>`;
}
