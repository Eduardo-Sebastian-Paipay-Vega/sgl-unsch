/**
 * Purga diferida de objetos huérfanos del landing en R2 (A6, PLAN_CARRUSELES §9.2).
 *
 * Al eliminar o reemplazar una imagen su WebP queda en R2 porque cachés y páginas abiertas aún la piden.
 * Este barrido diario borra los objetos de `public/landing/` que NO aparecen en `manifest.json` y tienen
 * más de `minAgeDays` días. Nunca toca `manifest.json` ni objetos del manifiesto vigente, y se detiene sin
 * borrar nada si el manifiesto no se puede leer o no es de un formato conocido.
 *
 * Modo por defecto `dry-run`: solo registra. Se activa con la variable `LANDING_PURGE_MODE=apply`.
 */

const R2_PREFIX = 'public/landing/';
const MANIFEST_KEY = `${R2_PREFIX}manifest.json`;
const IMAGE_KEY_RE = /^public\/landing\/[a-z0-9-]{1,40}\/[a-f0-9]{16}\.webp$/;
const REFERENCE_RE = /([a-z0-9-]{1,40}\/[a-f0-9]{16}\.webp)/g;

export const DEFAULT_MIN_AGE_DAYS = 30;
export const MAX_DELETES_PER_RUN = 200;

export interface PurgeObject {
  key: string;
  uploaded: Date;
}

export interface PurgePlan {
  /** `ok` = se puede borrar `toDelete`; cualquier otro valor aborta el barrido sin borrar. */
  status: 'ok' | 'manifest_unreadable' | 'manifest_unknown_format' | 'manifest_without_images';
  referenced: number;
  toDelete: string[];
  /** Candidatas que superaron el tope por ejecución y se dejan para el siguiente barrido. */
  deferred: number;
}

export function planLandingPurge(input: {
  manifestText: string | null;
  objects: PurgeObject[];
  now: Date;
  minAgeDays?: number;
}): PurgePlan {
  const empty = (status: PurgePlan['status']): PurgePlan => ({ status, referenced: 0, toDelete: [], deferred: 0 });
  if (!input.manifestText) return empty('manifest_unreadable');
  let manifest: { version?: unknown };
  try {
    manifest = JSON.parse(input.manifestText) as { version?: unknown };
  } catch {
    return empty('manifest_unreadable');
  }
  if (manifest.version !== 1 && manifest.version !== 2) return empty('manifest_unknown_format');

  const referenced = new Set<string>();
  for (const match of input.manifestText.matchAll(REFERENCE_RE)) referenced.add(`${R2_PREFIX}${match[1]}`);

  const images = input.objects.filter((o) => IMAGE_KEY_RE.test(o.key));
  // Un manifiesto sin ninguna imagen cuando el bucket sí las tiene es sospechoso (lectura truncada): no se purga.
  if (referenced.size === 0 && images.length > 0) return empty('manifest_without_images');

  const cutoff = input.now.getTime() - (input.minAgeDays ?? DEFAULT_MIN_AGE_DAYS) * 86_400_000;
  const candidates = images
    .filter((o) => !referenced.has(o.key) && o.uploaded.getTime() < cutoff)
    .map((o) => o.key)
    .sort();
  return {
    status: 'ok',
    referenced: referenced.size,
    toDelete: candidates.slice(0, MAX_DELETES_PER_RUN),
    deferred: Math.max(0, candidates.length - MAX_DELETES_PER_RUN)
  };
}

export interface PurgeBucket {
  get(key: string): Promise<{ text(): Promise<string> } | null>;
  list(options: { prefix: string; cursor?: string; limit?: number }): Promise<{
    objects: Array<{ key: string; uploaded: Date }>;
    truncated: boolean;
    cursor?: string;
  }>;
  delete(keys: string | string[]): Promise<void>;
}

export interface PurgeEnv {
  EVIDENCE_R2?: PurgeBucket;
  LANDING_PURGE_MODE?: string;
  LANDING_PURGE_MIN_AGE_DAYS?: string;
}

export async function runLandingPurge(
  env: PurgeEnv,
  now: Date = new Date(),
  log: (message: string) => void = (m) => console.log(m)
): Promise<PurgePlan | null> {
  if (!env.EVIDENCE_R2) return null;
  const apply = env.LANDING_PURGE_MODE === 'apply';
  const days = Number(env.LANDING_PURGE_MIN_AGE_DAYS);
  const minAgeDays = Number.isFinite(days) && days >= 7 ? days : DEFAULT_MIN_AGE_DAYS;

  const manifestObject = await env.EVIDENCE_R2.get(MANIFEST_KEY).catch(() => null);
  const manifestText = manifestObject ? await manifestObject.text().catch(() => null) : null;

  const objects: PurgeObject[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.EVIDENCE_R2.list({ prefix: R2_PREFIX, cursor, limit: 1000 });
    for (const o of page.objects) objects.push({ key: o.key, uploaded: o.uploaded });
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);

  const plan = planLandingPurge({ manifestText, objects, now, minAgeDays });
  if (plan.status !== 'ok') {
    log(`[landing-purge] abortado (${plan.status}); no se borra nada`);
    return plan;
  }
  if (apply && plan.toDelete.length > 0) await env.EVIDENCE_R2.delete(plan.toDelete);
  log(
    `[landing-purge] modo=${apply ? 'apply' : 'dry-run'} referenciadas=${plan.referenced} ` +
      `huérfanas=${plan.toDelete.length} pendientes=${plan.deferred} minAgeDays=${minAgeDays}` +
      (plan.toDelete.length ? ` claves=${plan.toDelete.join(',')}` : '')
  );
  return plan;
}
