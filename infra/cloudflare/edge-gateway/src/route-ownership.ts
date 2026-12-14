/**
 * Tabla de propiedad de rutas `ROUTE_OWNERSHIP` (KV) — M1-05, ADR-006 §2.3.
 * Lógica pura y sin dependencias de runtime: decide ANTES de leer el cuerpo y NUNCA lanza.
 * Cualquier fallo (KV caído, JSON inválido, modo/owner desconocido) devuelve `nest`.
 */
export const ROUTE_MODES = ['nest', 'shadow', 'canary', 'worker'] as const;
export type RouteMode = (typeof ROUTE_MODES)[number];

export const OWNERS = ['identity', 'assets', 'support', 'analytics', 'integrity', 'academic'] as const;
export type Owner = (typeof OWNERS)[number];

export interface OwnershipEntry {
  owner: Owner;
  mode: RouteMode;
  canaryPercent?: number;
  since?: string;
  chg?: string;
  idempotent?: boolean;
  evidence?: string;
  /** Rutas JSON con arrays sin ORDER BY (normalizador de `shadow`). */
  unordered?: string[];
}

export interface KvLike {
  get(key: string): Promise<string | null>;
}

export interface RouteItem {
  method: string;
  pattern: string;
  key: string;
  regex: RegExp;
  literals: number;
}

export type DecisionReason = 'kv' | 'no-entry' | 'no-route' | 'kv-error' | 'kv-timeout' | 'invalid-entry' | 'kv-missing' | 'force-nest' | 'breaker-open';

export interface Decision {
  /** Clave KV (`"GET /api/v1/x/{id}"`) o `undefined` si la ruta no está en el contrato. */
  key: string | undefined;
  mode: RouteMode;
  owner: Owner | 'nest';
  entry: OwnershipEntry | undefined;
  reason: DecisionReason;
}

export function compileRouteTable(rows: ReadonlyArray<readonly [string, string]>): RouteItem[] {
  return rows
    .map(([method, pattern]) => {
      const source = pattern
        .split('/')
        .map((seg) => (/^\{.+\}$/.test(seg) ? '[^/]+' : seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
        .join('/');
      return {
        method: method.toUpperCase(),
        pattern,
        key: `${method.toUpperCase()} ${pattern}`,
        regex: new RegExp(`^${source}/?$`),
        literals: pattern.split('/').filter((s) => s && !/^\{.+\}$/.test(s)).length
      };
    })
    .sort((a, b) => b.literals - a.literals);
}

export function matchRoute(table: readonly RouteItem[], method: string, pathname: string): RouteItem | undefined {
  const m = method.toUpperCase();
  return table.find((r) => r.method === m && r.regex.test(pathname));
}

/** Validación estricta: cualquier desviación invalida la entrada completa (⇒ `nest`). */
export function parseEntry(raw: string | null | undefined): OwnershipEntry | undefined {
  if (!raw) return undefined;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (!value || typeof value !== 'object') return undefined;
  const v = value as Record<string, unknown>;
  if (!(ROUTE_MODES as readonly unknown[]).includes(v.mode)) return undefined;
  if (!(OWNERS as readonly unknown[]).includes(v.owner)) return undefined;
  const entry: OwnershipEntry = { owner: v.owner as Owner, mode: v.mode as RouteMode };
  if (v.mode === 'canary') {
    const p = v.canaryPercent;
    if (typeof p !== 'number' || !Number.isFinite(p) || p < 0 || p > 100) return undefined;
    entry.canaryPercent = p;
  }
  if (v.idempotent !== undefined) {
    if (typeof v.idempotent !== 'boolean') return undefined;
    entry.idempotent = v.idempotent;
  }
  if (typeof v.since === 'string') entry.since = v.since;
  if (typeof v.chg === 'string') entry.chg = v.chg;
  if (typeof v.evidence === 'string') entry.evidence = v.evidence;
  if (Array.isArray(v.unordered) && v.unordered.every((s) => typeof s === 'string')) entry.unordered = v.unordered as string[];
  return entry;
}

const NEST = (key: string | undefined, reason: DecisionReason): Decision => ({ key, mode: 'nest', owner: 'nest', entry: undefined, reason });

export interface DecideOptions {
  kv: KvLike | undefined;
  table: readonly RouteItem[];
  method: string;
  pathname: string;
  forceNest?: boolean;
  /** Reloj y caché inyectables para pruebas. */
  nowMs?: () => number;
  cache?: Map<string, { at: number; raw: string | null }>;
  cacheTtlMs?: number;
  kvTimeoutMs?: number;
  /** Rutas con *breaker* abierto. */
  isOpen?: (key: string) => boolean;
}

const sharedCache = new Map<string, { at: number; raw: string | null }>();

/** Vacía la caché de 5 s del isolate (pruebas y reversión inmediata). */
export function clearOwnershipCache(): void {
  sharedCache.clear();
}

export async function decideRoute(o: DecideOptions): Promise<Decision> {
  try {
    const route = matchRoute(o.table, o.method, o.pathname);
    if (!route) return NEST(undefined, 'no-route');
    if (o.forceNest) return NEST(route.key, 'force-nest');
    if (!o.kv) return NEST(route.key, 'kv-missing');
    if (o.isOpen?.(route.key)) return NEST(route.key, 'breaker-open');

    const now = (o.nowMs ?? Date.now)();
    const cache = o.cache ?? sharedCache;
    const ttl = o.cacheTtlMs ?? 5_000;
    const hit = cache.get(route.key);
    let raw: string | null;
    if (hit && now - hit.at < ttl) {
      raw = hit.raw;
    } else {
      const timeoutMs = o.kvTimeoutMs ?? 150;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeout = new Promise<'timeout'>((resolve) => {
        timer = setTimeout(() => resolve('timeout'), timeoutMs);
      });
      const got = await Promise.race([o.kv.get(route.key), timeout]).finally(() => timer && clearTimeout(timer));
      if (got === 'timeout') return NEST(route.key, 'kv-timeout');
      raw = got;
      cache.set(route.key, { at: now, raw });
    }
    if (raw === null) return NEST(route.key, 'no-entry');
    const entry = parseEntry(raw);
    if (!entry) return NEST(route.key, 'invalid-entry');
    return { key: route.key, mode: entry.mode, owner: entry.mode === 'nest' ? 'nest' : entry.owner, entry, reason: 'kv' };
  } catch {
    return NEST(undefined, 'kv-error');
  }
}

/** FNV-1a de 32 bits → cubeta 0–99 estable por clave (misma persona, mismo destino). */
export function canaryBucket(stickyKey: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < stickyKey.length; i++) {
    h ^= stickyKey.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h % 100;
}

export function canaryTarget(percent: number, stickyKey: string): 'worker' | 'nest' {
  return canaryBucket(stickyKey) < percent ? 'worker' : 'nest';
}

/** *Breaker* por ruta y por isolate: abre tras `threshold` fallos en `windowMs`; permanece abierto `openMs`. */
export class RouteBreaker {
  private readonly failures = new Map<string, number[]>();
  private readonly openUntil = new Map<string, number>();
  private readonly threshold: number;
  private readonly windowMs: number;
  private readonly openMs: number;
  private readonly now: () => number;

  constructor(opts: { threshold?: number; windowMs?: number; openMs?: number; now?: () => number } = {}) {
    this.threshold = opts.threshold ?? 5;
    this.windowMs = opts.windowMs ?? 30_000;
    this.openMs = opts.openMs ?? 60_000;
    this.now = opts.now ?? Date.now;
  }

  isOpen = (key: string): boolean => {
    const until = this.openUntil.get(key);
    if (until === undefined) return false;
    if (this.now() >= until) {
      this.openUntil.delete(key);
      this.failures.delete(key);
      return false;
    }
    return true;
  };

  recordFailure(key: string): void {
    const t = this.now();
    const list = (this.failures.get(key) ?? []).filter((x) => t - x < this.windowMs);
    list.push(t);
    this.failures.set(key, list);
    if (list.length >= this.threshold) this.openUntil.set(key, t + this.openMs);
  }

  recordSuccess(key: string): void {
    this.failures.delete(key);
  }
}
