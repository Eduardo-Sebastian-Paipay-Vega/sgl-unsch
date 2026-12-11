/**
 * Colecciones de imágenes del portal público (SCR-001): zonas que muestran varias imágenes en carrusel.
 *
 * Plan: `docs/plan/PLAN_CARRUSELES_IMAGENES_PORTAL.md`. El manifiesto v2 guarda los slots fijos (patrón andino y
 * logotipo) y las colecciones; `parseLandingMediaManifest` acepta también el v1 de slots únicos y lo migra al leer,
 * de modo que ninguna imagen ya subida se pierde.
 */

import type { LandingMediaEntry } from './landing-media.js';

export const LANDING_MEDIA_COLLECTION_IDS = ['hero', 'capturas-escritorio', 'capturas-movil'] as const;
export type LandingMediaCollectionId = (typeof LANDING_MEDIA_COLLECTION_IDS)[number];

/** Slots que siguen siendo de una sola imagen (sin cambios hasta definir su funcionalidad). */
export const LANDING_MEDIA_FIXED_SLOT_IDS = ['patron-andino', 'logo'] as const;
export type LandingMediaFixedSlotId = (typeof LANDING_MEDIA_FIXED_SLOT_IDS)[number];

/** Áreas del sistema a las que se asocia una captura; el orden es el de las pestañas de la laptop. */
export const LANDING_MEDIA_AREAS = ['inventario', 'soporte', 'laboratorios', 'analitica', 'general'] as const;
export type LandingMediaArea = (typeof LANDING_MEDIA_AREAS)[number];

export const LANDING_MEDIA_AREA_LABELS: Readonly<Record<LandingMediaArea, string>> = {
  inventario: 'Inventario',
  soporte: 'Soporte',
  laboratorios: 'Laboratorios',
  analitica: 'Analítica',
  general: 'General'
};

/** Ruta simulada por defecto en la barra de la laptop cuando la captura no indica una. */
export const LANDING_MEDIA_AREA_DEFAULT_PATHS: Readonly<Record<LandingMediaArea, string>> = {
  inventario: 'sgl.unsch.edu.pe/activos',
  soporte: 'sgl.unsch.edu.pe/incidencias',
  laboratorios: 'sgl.unsch.edu.pe/laboratorios',
  analitica: 'sgl.unsch.edu.pe/reportes',
  general: 'sgl.unsch.edu.pe'
};

export const LANDING_MEDIA_ALT_MAX = 160;
export const LANDING_MEDIA_CAPTION_MAX = 90;
export const LANDING_MEDIA_PATH_MAX = 80;

/** Texto e imagen empaquetada que se usan cuando la colección está vacía. */
export interface LandingMediaItemDefault {
  src: string;
  alt: string;
  pie?: string;
  area?: LandingMediaArea;
  ruta?: string;
}

export interface LandingMediaCollectionDefinition {
  id: LandingMediaCollectionId;
  label: string;
  ubicacion: string;
  maxItems: number;
  /** Caja máxima en píxeles: la imagen se reduce para caber, nunca se amplía. */
  maxWidth: number;
  maxHeight: number;
  /** Calidad WebP (0–100). */
  quality: number;
  /** Proporción recomendada (ancho / alto); solo orientativa. */
  aspectRatio: number;
  /** Las capturas llevan área y pie de imagen obligatorios; la portada no. */
  requiresArea: boolean;
  requiresCaption: boolean;
  /** Admite ruta simulada (barra de dirección de la laptop). */
  allowsPath: boolean;
  defaults: readonly LandingMediaItemDefault[];
}

export const LANDING_MEDIA_COLLECTIONS: readonly LandingMediaCollectionDefinition[] = [
  {
    id: 'hero',
    label: 'Portada',
    ubicacion: 'Fondo a pantalla completa de la primera sección; las imágenes rotan con fundido.',
    maxItems: 6,
    maxWidth: 1920,
    maxHeight: 1280,
    quality: 82,
    aspectRatio: 16 / 9,
    requiresArea: false,
    requiresCaption: false,
    allowsPath: false,
    defaults: [{ src: '/brand/laboratorio-hero.webp', alt: 'Laboratorio de la UNSCH' }]
  },
  {
    id: 'capturas-escritorio',
    label: 'Capturas de escritorio',
    ubicacion: 'Pantalla de la laptop de módulos (una pestaña por área) y galería de áreas.',
    maxItems: 16,
    maxWidth: 1600,
    maxHeight: 1000,
    quality: 82,
    aspectRatio: 16 / 10,
    requiresArea: true,
    requiresCaption: true,
    allowsPath: true,
    defaults: [
      {
        src: '/brand/modulos/inventario.webp',
        alt: 'Inventario general de activos del SGL con filtros y tabla de bienes',
        pie: 'Bienes y equipos con trazabilidad.',
        area: 'inventario'
      },
      {
        src: '/brand/modulos/soporte.webp',
        alt: 'Bandeja de incidencias del SGL con indicadores por estado',
        pie: 'Incidencias y mantenimiento en un solo lugar.',
        area: 'soporte'
      },
      {
        src: '/brand/modulos/laboratorios.webp',
        alt: 'Directorio de laboratorios del SGL en vista de grilla',
        pie: 'Espacios que hacen posible aprender e investigar.',
        area: 'laboratorios'
      },
      {
        src: '/brand/modulos/analitica.webp',
        alt: 'Centro de reportes estructurados del SGL con plantillas oficiales',
        pie: 'Información para una mejor gestión.',
        area: 'analitica'
      }
    ]
  },
  {
    id: 'capturas-movil',
    label: 'Capturas móvil',
    ubicacion: 'Pantalla del teléfono en la sección «Gestión»; las capturas rotan dentro del teléfono.',
    maxItems: 8,
    maxWidth: 800,
    maxHeight: 1600,
    quality: 82,
    aspectRatio: 385 / 835,
    requiresArea: true,
    requiresCaption: true,
    allowsPath: false,
    defaults: [
      {
        src: '/brand/modulos/movil-incidencias.webp',
        alt: 'Bandeja de incidencias del SGL en un teléfono, con indicadores de incidencias registradas, en atención y críticas',
        pie: 'Incidencias desde cualquier lugar.',
        area: 'soporte'
      }
    ]
  }
];

export function isLandingMediaCollectionId(value: string): value is LandingMediaCollectionId {
  return (LANDING_MEDIA_COLLECTION_IDS as readonly string[]).includes(value);
}

export function isLandingMediaFixedSlotId(value: string): value is LandingMediaFixedSlotId {
  return (LANDING_MEDIA_FIXED_SLOT_IDS as readonly string[]).includes(value);
}

export function isLandingMediaArea(value: unknown): value is LandingMediaArea {
  return typeof value === 'string' && (LANDING_MEDIA_AREAS as readonly string[]).includes(value);
}

export function getLandingMediaCollection(id: LandingMediaCollectionId): LandingMediaCollectionDefinition {
  const collection = LANDING_MEDIA_COLLECTIONS.find((c) => c.id === id);
  if (!collection) throw new Error(`Colección de landing desconocida: ${id}`);
  return collection;
}

/** Imagen de una colección, ya convertida a WebP y publicada. */
export interface LandingMediaItem {
  /** Identificador estable del item (uuid; `legacy-<slot>` para los migrados del manifiesto v1). */
  id: string;
  /** Ruta pública e inmutable (`/api/v1/public/landing-media/<prefijo>/<hash>.webp`). */
  src: string;
  width: number;
  height: number;
  bytes: number;
  originalBytes: number;
  originalMime: string;
  alt: string;
  pie?: string;
  area?: LandingMediaArea;
  ruta?: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface LandingMediaManifestV2 {
  version: 2;
  /** Se incrementa en cada escritura; las escrituras exigen `If-Match` con este valor. */
  revision: number;
  updatedAt: string;
  slots: Partial<Record<LandingMediaFixedSlotId, LandingMediaEntry>>;
  /** Orden del arreglo = orden de aparición en el carrusel. */
  collections: Partial<Record<LandingMediaCollectionId, LandingMediaItem[]>>;
}

/** Fila de la pantalla de administración: definición + items vigentes. */
export interface LandingMediaCollectionStatusDto extends LandingMediaCollectionDefinition {
  items: LandingMediaItem[];
  revision: number;
}

/** Campos de texto que acompañan al archivo al agregar una imagen (multipart). */
export interface CreateLandingMediaItemDto {
  alt: string;
  pie?: string;
  area?: LandingMediaArea;
  ruta?: string;
}

export type UpdateLandingMediaItemDto = Partial<CreateLandingMediaItemDto>;

/** Resultado de agregar o reemplazar el archivo de un item: incluye el ahorro de peso y la colección ya actualizada. */
export interface LandingMediaItemUploadResultDto {
  item: LandingMediaItem;
  collection: LandingMediaCollectionStatusDto;
  originalBytes: number;
  optimizedBytes: number;
  /** Porcentaje de ahorro respecto del original (0–100, puede ser negativo). */
  savingsPercent: number;
}

export interface ReorderLandingMediaItemsDto {
  /** Todos los ids de la colección, en el orden nuevo (permutación exacta). */
  ids: string[];
}

/** Ruta pública válida de una imagen gestionada; cualquier otra se descarta. */
export const LANDING_MEDIA_MANAGED_SRC_RE = /^\/api\/v1\/public\/landing-media\/[a-z0-9-]+\/[a-f0-9]{16}\.webp$/;

export type LandingMediaLegacySlotTarget =
  | { collection: LandingMediaCollectionId; defaultIndex: number }
  | { slot: LandingMediaFixedSlotId };

/** Dónde termina cada slot del manifiesto v1 al migrarlo a v2 (y a dónde apuntan los endpoints por slot). */
export const LANDING_MEDIA_LEGACY_SLOT_TARGETS: Readonly<Record<string, LandingMediaLegacySlotTarget>> = {
  hero: { collection: 'hero', defaultIndex: 0 },
  'patron-andino': { slot: 'patron-andino' },
  logo: { slot: 'logo' },
  'captura-inventario': { collection: 'capturas-escritorio', defaultIndex: 0 },
  'captura-soporte': { collection: 'capturas-escritorio', defaultIndex: 1 },
  'captura-laboratorios': { collection: 'capturas-escritorio', defaultIndex: 2 },
  'captura-analitica': { collection: 'capturas-escritorio', defaultIndex: 3 },
  'captura-movil-incidencias': { collection: 'capturas-movil', defaultIndex: 0 }
};

export function emptyLandingMediaManifest(): LandingMediaManifestV2 {
  return { version: 2, revision: 0, updatedAt: new Date(0).toISOString(), slots: {}, collections: {} };
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function optionalText(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  return text ? text.slice(0, max) : undefined;
}

function toIso(value: unknown): string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : new Date(0).toISOString();
}

/** Comprueba la imagen publicada que comparten la entrada v1 y el item v2. */
function hasValidImage(raw: UnknownRecord): boolean {
  return (
    typeof raw.src === 'string' &&
    LANDING_MEDIA_MANAGED_SRC_RE.test(raw.src) &&
    isPositiveInt(raw.width) &&
    isPositiveInt(raw.height)
  );
}

function parseEntry(raw: unknown, slot: LandingMediaFixedSlotId): LandingMediaEntry | null {
  if (!isRecord(raw) || !hasValidImage(raw)) return null;
  return {
    slot,
    src: raw.src as string,
    width: raw.width as number,
    height: raw.height as number,
    bytes: isNonNegativeNumber(raw.bytes) ? raw.bytes : 0,
    originalBytes: isNonNegativeNumber(raw.originalBytes) ? raw.originalBytes : 0,
    originalMime: typeof raw.originalMime === 'string' ? raw.originalMime : 'image/webp',
    updatedAt: toIso(raw.updatedAt),
    ...(typeof raw.updatedBy === 'string' ? { updatedBy: raw.updatedBy } : {})
  };
}

function parseItem(raw: unknown, collection: LandingMediaCollectionDefinition): LandingMediaItem | null {
  if (!isRecord(raw) || !hasValidImage(raw)) return null;
  if (typeof raw.id !== 'string' || !/^[A-Za-z0-9-]{1,64}$/.test(raw.id)) return null;
  const alt = optionalText(raw.alt, LANDING_MEDIA_ALT_MAX);
  if (!alt) return null;
  const area = isLandingMediaArea(raw.area) ? raw.area : undefined;
  if (collection.requiresArea && !area) return null;
  const pie = optionalText(raw.pie, LANDING_MEDIA_CAPTION_MAX);
  const ruta = collection.allowsPath ? optionalText(raw.ruta, LANDING_MEDIA_PATH_MAX) : undefined;
  return {
    id: raw.id,
    src: raw.src as string,
    width: raw.width as number,
    height: raw.height as number,
    bytes: isNonNegativeNumber(raw.bytes) ? raw.bytes : 0,
    originalBytes: isNonNegativeNumber(raw.originalBytes) ? raw.originalBytes : 0,
    originalMime: typeof raw.originalMime === 'string' ? raw.originalMime : 'image/webp',
    alt,
    ...(pie ? { pie } : {}),
    ...(area ? { area } : {}),
    ...(ruta ? { ruta } : {}),
    updatedAt: toIso(raw.updatedAt),
    ...(typeof raw.updatedBy === 'string' ? { updatedBy: raw.updatedBy } : {})
  };
}

function parseV2(raw: UnknownRecord): LandingMediaManifestV2 {
  const manifest = emptyLandingMediaManifest();
  manifest.revision = isNonNegativeNumber(raw.revision) && Number.isInteger(raw.revision) ? raw.revision : 0;
  manifest.updatedAt = toIso(raw.updatedAt);
  const slots = isRecord(raw.slots) ? raw.slots : {};
  for (const id of LANDING_MEDIA_FIXED_SLOT_IDS) {
    const entry = parseEntry(slots[id], id);
    if (entry) manifest.slots[id] = entry;
  }
  const collections = isRecord(raw.collections) ? raw.collections : {};
  for (const definition of LANDING_MEDIA_COLLECTIONS) {
    const list = collections[definition.id];
    if (!Array.isArray(list)) continue;
    const seen = new Set<string>();
    const items: LandingMediaItem[] = [];
    for (const candidate of list) {
      const item = parseItem(candidate, definition);
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
      if (items.length === definition.maxItems) break;
    }
    if (items.length) manifest.collections[definition.id] = items;
  }
  return manifest;
}

/** v1 → v2: cada slot reemplazado pasa a su colección con el texto por defecto de la imagen que sustituía. */
function migrateV1(raw: UnknownRecord): LandingMediaManifestV2 {
  const manifest = emptyLandingMediaManifest();
  manifest.updatedAt = toIso(raw.updatedAt);
  const slots = isRecord(raw.slots) ? raw.slots : {};
  for (const [slotId, target] of Object.entries(LANDING_MEDIA_LEGACY_SLOT_TARGETS)) {
    const value = slots[slotId];
    if (!isRecord(value) || !hasValidImage(value)) continue;
    if ('slot' in target) {
      const entry = parseEntry(value, target.slot);
      if (entry) manifest.slots[target.slot] = entry;
      continue;
    }
    const definition = getLandingMediaCollection(target.collection);
    const fallback = definition.defaults[target.defaultIndex];
    const item = parseItem(
      { ...value, id: `legacy-${slotId}`, alt: fallback?.alt, pie: fallback?.pie, area: fallback?.area },
      definition
    );
    if (!item) continue;
    (manifest.collections[target.collection] ??= []).push(item);
  }
  return manifest;
}

/**
 * Lee un manifiesto en cualquier versión y devuelve un v2 saneado: descarta slots, colecciones e items desconocidos
 * o inválidos (rutas fuera del prefijo público, sin alt, sin área cuando se exige), ids repetidos y excedentes.
 * Nunca lanza: ante un contenido ilegible devuelve un manifiesto vacío y el portal usa sus imágenes por defecto.
 */
export function parseLandingMediaManifest(raw: unknown): LandingMediaManifestV2 {
  if (!isRecord(raw)) return emptyLandingMediaManifest();
  if (raw.version === 2) return parseV2(raw);
  if (raw.version === 1) return migrateV1(raw);
  return emptyLandingMediaManifest();
}
