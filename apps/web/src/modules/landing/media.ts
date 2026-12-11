import {
  LANDING_MEDIA_SLOTS,
  isLandingMediaSlotId,
  type LandingMediaManifest,
  type LandingMediaSlotId
} from '@sgl-unsch/contracts';

/** Imagen resuelta para el landing: la reemplazada por el ADMIN o la empaquetada con la web. */
export interface LandingImage {
  src: string;
  /** true si viene de R2 (ya es WebP optimizado: se sirve sin pasar por el optimizador de next/image). */
  managed: boolean;
  width?: number;
  height?: number;
}

export type LandingImages = Record<LandingMediaSlotId, LandingImage>;

const MANAGED_SRC_RE = /^\/api\/v1\/public\/landing-media\/[a-z0-9-]+\/[a-f0-9]{16}\.webp$/;

/**
 * Origen desde el que se piden las imágenes gestionadas. En Cloudflare es el mismo dominio (el Worker web
 * reenvía `/api/v1/*` al gateway); en desarrollo la API vive en otro puerto (`NEXT_PUBLIC_API_URL`).
 */
export function landingMediaOrigin(apiUrl = process.env.NEXT_PUBLIC_API_URL): string {
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) return new URL(apiUrl).origin;
  return process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3001';
}

/** Combina el manifiesto con las imágenes por defecto; cualquier entrada inválida se ignora. */
export function resolveLandingImages(manifest: LandingMediaManifest | null, origin = landingMediaOrigin()): LandingImages {
  const images = {} as LandingImages;
  for (const slot of LANDING_MEDIA_SLOTS) {
    images[slot.id] = { src: slot.defaultSrc, managed: false };
  }
  const entries = manifest && typeof manifest.slots === 'object' && manifest.slots ? manifest.slots : {};
  for (const [id, entry] of Object.entries(entries)) {
    if (!isLandingMediaSlotId(id) || !entry || typeof entry.src !== 'string' || !MANAGED_SRC_RE.test(entry.src)) continue;
    images[id] = { src: `${origin}${entry.src}`, managed: true, width: entry.width, height: entry.height };
  }
  return images;
}

export const DEFAULT_LANDING_IMAGES: LandingImages = resolveLandingImages(null, '');
