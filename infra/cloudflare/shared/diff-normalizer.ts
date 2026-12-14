/**
 * Normalizador determinista de respuestas para el modo `shadow` (M1-06).
 * Elimina campos volátiles por lista explícita, ordena claves y compara sin exponer valores (solo rutas JSON + hash).
 */
export const VOLATILE_FIELDS: ReadonlySet<string> = new Set([
  'timestamp',
  'correlationId',
  'fechaGeneracion',
  'uptimeSeconds',
  'generadoEn'
]);

export const VOLATILE_HEADERS: readonly string[] = [
  'date',
  'x-correlation-id',
  'x-served-by',
  'x-route-mode',
  'x-cache-source',
  'cf-ray',
  'server',
  'content-length',
  'etag',
  'set-cookie'
];

export interface NormalizeOptions {
  /** Rutas JSON (p. ej. `data.items`) cuyos arrays se ordenan por `sortKey` por carecer de ORDER BY. */
  unordered?: readonly string[];
  sortKey?: string;
  /** Campos volátiles adicionales para la ruta. */
  ignore?: readonly string[];
}

export interface Diff {
  path: string;
  nestHash: string;
  workerHash: string;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

export function normalizeValue(value: unknown, opts: NormalizeOptions = {}, path = ''): unknown {
  if (Array.isArray(value)) {
    const items = value.map((v, i) => normalizeValue(v, opts, `${path}[${i}]`));
    if (opts.unordered?.includes(path)) {
      const key = opts.sortKey ?? 'id';
      return [...items].sort((a, b) => String((a as Record<string, unknown>)?.[key] ?? '').localeCompare(String((b as Record<string, unknown>)?.[key] ?? '')));
    }
    return items;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as object).sort()) {
      if (VOLATILE_FIELDS.has(key) || opts.ignore?.includes(key)) continue;
      out[key] = normalizeValue((value as Record<string, unknown>)[key], opts, path ? `${path}.${key}` : key);
    }
    return out;
  }
  if (typeof value === 'string' && ISO_DATE.test(value)) {
    const t = Date.parse(value);
    if (!Number.isNaN(t)) return new Date(t).toISOString();
  }
  return value;
}

/** Hash FNV-1a de 32 bits (suficiente para no exponer valores; no es criptográfico). */
export function shortHash(value: unknown): string {
  const s = JSON.stringify(value) ?? 'undefined';
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function walk(a: unknown, b: unknown, path: string, out: Diff[], limit: number): void {
  if (out.length >= limit) return;
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  const aObj = a && typeof a === 'object';
  const bObj = b && typeof b === 'object';
  if (aObj && bObj && Array.isArray(a) === Array.isArray(b)) {
    const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
    for (const k of keys) {
      walk((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], Array.isArray(a) ? `${path}[${k}]` : path ? `${path}.${k}` : k, out, limit);
    }
    return;
  }
  out.push({ path: path || '$', nestHash: shortHash(a), workerHash: shortHash(b) });
}

export interface CompareResult {
  equal: boolean;
  diffs: Diff[];
}

export function compareNormalized(nest: unknown, worker: unknown, opts: NormalizeOptions = {}, limit = 20): CompareResult {
  const diffs: Diff[] = [];
  walk(normalizeValue(nest, opts), normalizeValue(worker, opts), '', diffs, limit);
  return { equal: diffs.length === 0, diffs };
}
