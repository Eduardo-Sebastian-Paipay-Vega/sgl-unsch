/**
 * Imágenes gestionables del portal público (`/`, SCR-001).
 *
 * Cada slot es una imagen que el ADMIN puede reemplazar sin redeploy. La imagen subida se convierte a WebP
 * en el servidor, se guarda en R2 con un nombre por contenido y el landing la lee del manifiesto
 * (`/api/v1/public/landing-media/manifest.json`); si el slot no tiene reemplazo, se usa `defaultSrc`.
 */

import type { LandingMediaFixedSlotId } from './landing-media-collections.js';

/**
 * @deprecated Catálogo del manifiesto v1 (un slot = una imagen). Solo se conserva como lectura de compatibilidad:
 * `parseLandingMediaManifest` lo necesita para migrar el `manifest.json` v1 que sigue en producción hasta la primera
 * escritura v2, y el portal lo usa para servir los prefijos antiguos. La gestión actual usa
 * `LANDING_MEDIA_FIXED_SLOT_IDS` (patrón andino y logotipo) y `LANDING_MEDIA_COLLECTION_IDS`.
 */
export const LANDING_MEDIA_SLOT_IDS = [
  'hero',
  'patron-andino',
  'logo',
  'captura-inventario',
  'captura-soporte',
  'captura-laboratorios',
  'captura-analitica',
  'captura-movil-incidencias'
] as const;

export type LandingMediaSlotId = (typeof LANDING_MEDIA_SLOT_IDS)[number];

export interface LandingMediaSlotDefinition {
  id: LandingMediaSlotId;
  /** Nombre corto para la pantalla de administración. */
  label: string;
  /** Dónde aparece la imagen en el landing. */
  ubicacion: string;
  /** Imagen empaquetada con la web (`apps/web/public`), usada como respaldo. */
  defaultSrc: string;
  /** Caja máxima en píxeles: la imagen se reduce para caber, nunca se amplía. */
  maxWidth: number;
  maxHeight: number;
  /** Calidad WebP (0–100). */
  quality: number;
  /** Proporción recomendada (ancho / alto) para que el encuadre no cambie; solo orientativa. */
  aspectRatio?: number;
}

export const LANDING_MEDIA_SLOTS: readonly LandingMediaSlotDefinition[] = [
  {
    id: 'hero',
    label: 'Portada (hero)',
    ubicacion: 'Fondo a pantalla completa de la primera sección.',
    defaultSrc: '/brand/laboratorio-hero.webp',
    maxWidth: 1920,
    maxHeight: 1280,
    quality: 82,
    aspectRatio: 16 / 9
  },
  {
    id: 'patron-andino',
    label: 'Patrón andino',
    ubicacion: 'Fondo en mosaico de todo el landing (tesela sin costuras de 2000 px de ancho).',
    defaultSrc: '/brand/patron-andino-tile.webp',
    maxWidth: 2560,
    maxHeight: 1024,
    quality: 82
  },
  {
    id: 'logo',
    label: 'Logotipo UNSCH Labs',
    ubicacion: 'Barra de navegación superior (la vista previa al compartir el enlace conserva el PNG original).',
    defaultSrc: '/brand/unsch-labs.png',
    maxWidth: 800,
    maxHeight: 400,
    quality: 90
  },
  {
    id: 'captura-inventario',
    label: 'Captura · Inventario',
    ubicacion: 'Galería de áreas y pestaña «Inventario» de la laptop de módulos.',
    defaultSrc: '/brand/modulos/inventario.webp',
    maxWidth: 1600,
    maxHeight: 1000,
    quality: 82,
    aspectRatio: 16 / 10
  },
  {
    id: 'captura-soporte',
    label: 'Captura · Soporte',
    ubicacion: 'Galería de áreas y pestaña «Soporte» de la laptop de módulos.',
    defaultSrc: '/brand/modulos/soporte.webp',
    maxWidth: 1600,
    maxHeight: 1000,
    quality: 82,
    aspectRatio: 16 / 10
  },
  {
    id: 'captura-laboratorios',
    label: 'Captura · Laboratorios',
    ubicacion: 'Galería de áreas y pestaña «Laboratorios» de la laptop de módulos.',
    defaultSrc: '/brand/modulos/laboratorios.webp',
    maxWidth: 1600,
    maxHeight: 1000,
    quality: 82,
    aspectRatio: 16 / 10
  },
  {
    id: 'captura-analitica',
    label: 'Captura · Analítica',
    ubicacion: 'Galería de áreas y pestaña «Analítica» de la laptop de módulos.',
    defaultSrc: '/brand/modulos/analitica.webp',
    maxWidth: 1600,
    maxHeight: 1000,
    quality: 82,
    aspectRatio: 16 / 10
  },
  {
    id: 'captura-movil-incidencias',
    label: 'Captura móvil · Incidencias',
    ubicacion: 'Pantalla del teléfono en la sección «Gestión».',
    defaultSrc: '/brand/modulos/movil-incidencias.webp',
    maxWidth: 800,
    maxHeight: 1600,
    quality: 82,
    aspectRatio: 385 / 835
  }
];

/** Tamaño máximo del archivo original que acepta la subida. */
export const LANDING_MEDIA_MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Formatos de entrada aceptados (se detectan por la firma del archivo, no por la extensión). */
export const LANDING_MEDIA_ACCEPTED_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const;

/** Prefijo público bajo el que el edge-gateway sirve las imágenes gestionadas. */
export const LANDING_MEDIA_PUBLIC_PATH = '/api/v1/public/landing-media';

export function isLandingMediaSlotId(value: string): value is LandingMediaSlotId {
  return (LANDING_MEDIA_SLOT_IDS as readonly string[]).includes(value);
}

export function getLandingMediaSlot(id: LandingMediaSlotId): LandingMediaSlotDefinition {
  const slot = LANDING_MEDIA_SLOTS.find((s) => s.id === id);
  if (!slot) throw new Error(`Slot de landing desconocido: ${id}`);
  return slot;
}

/** Entrada del manifiesto para un slot reemplazado. */
export interface LandingMediaEntry {
  slot: LandingMediaSlotId;
  /** Ruta pública e inmutable (`/api/v1/public/landing-media/<slot>/<hash>.webp`). */
  src: string;
  width: number;
  height: number;
  bytes: number;
  /** Peso del archivo que subió el ADMIN, antes de convertir. */
  originalBytes: number;
  originalMime: string;
  updatedAt: string;
  updatedBy?: string;
}

/** @deprecated Manifiesto v1: solo lectura de compatibilidad (se migra a `LandingMediaManifestV2` al leer). */
export interface LandingMediaManifest {
  version: 1;
  updatedAt: string;
  slots: Partial<Record<LandingMediaSlotId, LandingMediaEntry>>;
}

/**
 * Fila de la pantalla de administración de un slot fijo (patrón andino o logotipo): definición + reemplazo vigente.
 * Portada y capturas ya no son slots: se gestionan por colección (`LandingMediaCollectionStatusDto`).
 */
export interface LandingMediaSlotStatusDto extends LandingMediaSlotDefinition {
  id: LandingMediaFixedSlotId;
  current: LandingMediaEntry | null;
}

export interface LandingMediaUploadResultDto {
  entry: LandingMediaEntry;
  originalBytes: number;
  optimizedBytes: number;
  /** Porcentaje de ahorro respecto del original (0–100, puede ser negativo). */
  savingsPercent: number;
}
