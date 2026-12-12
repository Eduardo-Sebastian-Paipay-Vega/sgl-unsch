import {
  LANDING_MEDIA_COLLECTIONS,
  LANDING_MEDIA_FIXED_SLOT_IDS,
  getLandingMediaSlot,
  parseLandingMediaManifest,
  type LandingMediaArea,
  type LandingMediaCollectionId,
  type LandingMediaFixedSlotId
} from '@sgl-unsch/contracts';

/** Imagen resuelta para el landing: la reemplazada por el ADMIN o la empaquetada con la web. */
export interface LandingImage {
  src: string;
  /** true si viene de R2 (ya es WebP optimizado: se sirve sin pasar por el optimizador de next/image). */
  managed: boolean;
  width?: number;
  height?: number;
}

/** Imagen de un carrusel, con los textos que la acompañan. */
export interface LandingCarouselImage extends LandingImage {
  /** Clave estable para React (id del item, o `default-<n>` para las empaquetadas). */
  key: string;
  alt: string;
  pie?: string;
  area?: LandingMediaArea;
  ruta?: string;
}

export interface LandingMedia {
  slots: Record<LandingMediaFixedSlotId, LandingImage>;
  /** Nunca vacías: si el ADMIN no subió nada, contienen las imágenes por defecto de la colección. */
  collections: Record<LandingMediaCollectionId, LandingCarouselImage[]>;
}

/**
 * Origen desde el que se piden las imágenes gestionadas. En Cloudflare es el mismo dominio (el Worker web
 * reenvía `/api/v1/*` al gateway); en desarrollo la API vive en otro puerto (`NEXT_PUBLIC_API_URL`).
 */
export function landingMediaOrigin(apiUrl = process.env.NEXT_PUBLIC_API_URL): string {
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) return new URL(apiUrl).origin;
  return process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3001';
}

/**
 * Combina el manifiesto v2 (crudo o saneado) con las imágenes por defecto. El saneado lo hace
 * `parseLandingMediaManifest`: cualquier entrada inválida o fuera del prefijo público se ignora.
 */
export function resolveLandingMedia(manifest: unknown, origin = landingMediaOrigin()): LandingMedia {
  const parsed = parseLandingMediaManifest(manifest);

  const slots = {} as LandingMedia['slots'];
  for (const id of LANDING_MEDIA_FIXED_SLOT_IDS) {
    const entry = parsed.slots[id];
    slots[id] = entry
      ? { src: `${origin}${entry.src}`, managed: true, width: entry.width, height: entry.height }
      : { src: getLandingMediaSlot(id).defaultSrc, managed: false };
  }

  const collections = {} as LandingMedia['collections'];
  for (const definition of LANDING_MEDIA_COLLECTIONS) {
    const items = parsed.collections[definition.id] ?? [];
    collections[definition.id] = items.length
      ? items.map((item) => ({
          key: item.id,
          src: `${origin}${item.src}`,
          managed: true,
          width: item.width,
          height: item.height,
          alt: item.alt,
          ...(item.pie ? { pie: item.pie } : {}),
          ...(item.area ? { area: item.area } : {}),
          ...(item.ruta ? { ruta: item.ruta } : {})
        }))
      : definition.defaults.map((fallback, i) => ({ key: `default-${i}`, managed: false, ...fallback }));
  }

  return { slots, collections };
}

/** Medios por defecto (sin manifiesto): imágenes empaquetadas en `public/brand/`. */
export const DEFAULT_LANDING_MEDIA: LandingMedia = resolveLandingMedia(null, '');
