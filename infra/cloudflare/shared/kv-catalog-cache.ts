/**
 * Caché distribuida en Workers KV para catálogos de lectura frecuente (IMP-18, RNF-REN-10).
 * TTL máximo estricto de 60 segundos e invalidación explícita por tenant tras mutaciones.
 */

export interface KvNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export const MAX_CATALOG_TTL_SECONDS = 60;

export function catalogCacheKey(tenantId: string, catalogName: string): string {
  return `cat:${tenantId}:${catalogName}`;
}

export async function getOrLoadCatalog<T>(
  kv: KvNamespaceLike | undefined,
  tenantId: string,
  catalogName: string,
  loader: () => Promise<T>,
  ttlSeconds = MAX_CATALOG_TTL_SECONDS
): Promise<{ data: T; source: 'kv' | 'origin' }> {
  const key = catalogCacheKey(tenantId, catalogName);
  if (kv) {
    const raw = await kv.get(key).catch(() => null);
    if (raw) {
      try {
        return { data: JSON.parse(raw) as T, source: 'kv' };
      } catch {
        // Ignora entrada corrupta y recarga desde origen
      }
    }
  }

  const data = await loader();
  if (kv) {
    const clampedTtl = Math.min(Math.max(1, Math.floor(ttlSeconds)), MAX_CATALOG_TTL_SECONDS);
    await kv.put(key, JSON.stringify(data), { expirationTtl: clampedTtl }).catch(() => undefined);
  }
  return { data, source: 'origin' };
}

export async function invalidateCatalog(
  kv: KvNamespaceLike | undefined,
  tenantId: string,
  catalogName: string
): Promise<void> {
  if (!kv) return;
  await kv.delete(catalogCacheKey(tenantId, catalogName)).catch(() => undefined);
}
