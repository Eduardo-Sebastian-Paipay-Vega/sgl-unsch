import {
  LANDING_MEDIA_ACCEPTED_MIMES,
  LANDING_MEDIA_MAX_UPLOAD_BYTES,
  type CreateLandingMediaItemDto,
  type LandingMediaCollectionId,
  type LandingMediaCollectionStatusDto,
  type LandingMediaItem,
  type LandingMediaItemUploadResultDto,
  type LandingMediaFixedSlotId,
  type LandingMediaSlotStatusDto,
  type LandingMediaUploadResultDto
} from '@sgl-unsch/contracts';
import { ApiClientError, apiFetch } from '@/shared/api/client';
import { landingMediaOrigin } from '@/modules/landing/media';

/** La conversión con sharp en el Container puede tardar más que una petición normal (arranque en frío incluido). */
const UPLOAD_TIMEOUT_MS = 90_000;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Ruta de vista previa: el reemplazo vigente (R2) o la imagen empaquetada con la web. */
export function previewSrc(slot: LandingMediaSlotStatusDto, origin = landingMediaOrigin()): string {
  return slot.current ? `${origin}${slot.current.src}` : slot.defaultSrc;
}

/** Validación previa en el navegador (la API vuelve a validar el tipo real por la firma de bytes). */
export function validateLandingImageFile(file: Pick<File, 'type' | 'size' | 'name'>): string | null {
  if (!(LANDING_MEDIA_ACCEPTED_MIMES as readonly string[]).includes(file.type)) {
    return `${file.name}: formato no admitido. Usa JPG, PNG, WebP o AVIF.`;
  }
  if (file.size > LANDING_MEDIA_MAX_UPLOAD_BYTES) {
    return `${file.name}: supera el máximo de ${formatBytes(LANDING_MEDIA_MAX_UPLOAD_BYTES)} (${formatBytes(file.size)}).`;
  }
  if (file.size === 0) return `${file.name}: el archivo está vacío.`;
  return null;
}

/** Ruta de vista previa de un item publicado en R2 (la ruta pública es relativa al origen de la API). */
export function itemPreviewSrc(item: Pick<LandingMediaItem, 'src'>, origin = landingMediaOrigin()): string {
  return `${origin}${item.src}`;
}

/** 412: otro administrador cambió el manifiesto (o el `If-Match` no es una revisión válida). */
export function isRevisionConflict(error: unknown): boolean {
  return error instanceof ApiClientError && error.statusCode === 412;
}

export function describeLandingMediaError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.statusCode === 403) return 'Solo el administrador (ADMIN) puede cambiar las imágenes del portal.';
    const msg = error.errorDetails?.message;
    const text = Array.isArray(msg) ? msg.join(' ') : msg;
    if (text) return text;
    return `El servidor respondió ${error.statusCode}.`;
  }
  if (error instanceof Error && error.message) return error.message;
  return 'No se pudo completar la operación.';
}

export const landingMediaAdapter = {
  async listar(): Promise<LandingMediaSlotStatusDto[]> {
    const res = await apiFetch<LandingMediaSlotStatusDto[]>('/landing/imagenes', { skipSystemRedirect: true });
    return res.data ?? [];
  },

  async reemplazar(slot: LandingMediaFixedSlotId, file: File): Promise<LandingMediaUploadResultDto> {
    const body = new FormData();
    body.append('archivo', file, file.name);
    const res = await apiFetch<LandingMediaUploadResultDto>(`/landing/imagenes/${encodeURIComponent(slot)}`, {
      method: 'POST',
      body,
      timeoutMs: UPLOAD_TIMEOUT_MS,
      skipSystemRedirect: true
    });
    return res.data;
  },

  async restaurar(slot: LandingMediaFixedSlotId): Promise<LandingMediaSlotStatusDto> {
    const res = await apiFetch<LandingMediaSlotStatusDto>(`/landing/imagenes/${encodeURIComponent(slot)}`, {
      method: 'DELETE',
      skipSystemRedirect: true
    });
    return res.data;
  },

  // ---- Colecciones (portada y capturas): todas las escrituras exigen la revisión vigente (If-Match) ----

  async listarColecciones(): Promise<LandingMediaCollectionStatusDto[]> {
    const res = await apiFetch<LandingMediaCollectionStatusDto[]>('/landing/colecciones', { skipSystemRedirect: true });
    return res.data ?? [];
  },

  async agregarItem(
    coleccion: LandingMediaCollectionId,
    file: File,
    fields: CreateLandingMediaItemDto,
    revision: number
  ): Promise<LandingMediaItemUploadResultDto> {
    const body = new FormData();
    body.append('archivo', file, file.name);
    body.append('alt', fields.alt);
    if (fields.pie) body.append('pie', fields.pie);
    if (fields.area) body.append('area', fields.area);
    if (fields.ruta) body.append('ruta', fields.ruta);
    const res = await apiFetch<LandingMediaItemUploadResultDto>(`/landing/colecciones/${coleccion}/items`, {
      method: 'POST',
      body,
      ifMatch: revision,
      timeoutMs: UPLOAD_TIMEOUT_MS,
      skipSystemRedirect: true
    });
    return res.data;
  },

  async reemplazarArchivoItem(
    coleccion: LandingMediaCollectionId,
    itemId: string,
    file: File,
    revision: number
  ): Promise<LandingMediaItemUploadResultDto> {
    const body = new FormData();
    body.append('archivo', file, file.name);
    const res = await apiFetch<LandingMediaItemUploadResultDto>(
      `/landing/colecciones/${coleccion}/items/${encodeURIComponent(itemId)}/archivo`,
      { method: 'POST', body, ifMatch: revision, timeoutMs: UPLOAD_TIMEOUT_MS, skipSystemRedirect: true }
    );
    return res.data;
  },

  async editarItem(
    coleccion: LandingMediaCollectionId,
    itemId: string,
    fields: CreateLandingMediaItemDto,
    revision: number
  ): Promise<LandingMediaCollectionStatusDto> {
    const res = await apiFetch<LandingMediaCollectionStatusDto>(
      `/landing/colecciones/${coleccion}/items/${encodeURIComponent(itemId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          alt: fields.alt,
          pie: fields.pie ?? '',
          ruta: fields.ruta ?? '',
          ...(fields.area ? { area: fields.area } : {})
        }),
        ifMatch: revision,
        skipSystemRedirect: true
      }
    );
    return res.data;
  },

  async reordenar(
    coleccion: LandingMediaCollectionId,
    ids: string[],
    revision: number
  ): Promise<LandingMediaCollectionStatusDto> {
    const res = await apiFetch<LandingMediaCollectionStatusDto>(`/landing/colecciones/${coleccion}/orden`, {
      method: 'PUT',
      body: JSON.stringify({ ids }),
      ifMatch: revision,
      skipSystemRedirect: true
    });
    return res.data;
  },

  async eliminarItem(
    coleccion: LandingMediaCollectionId,
    itemId: string,
    revision: number
  ): Promise<LandingMediaCollectionStatusDto> {
    const res = await apiFetch<LandingMediaCollectionStatusDto>(
      `/landing/colecciones/${coleccion}/items/${encodeURIComponent(itemId)}`,
      { method: 'DELETE', ifMatch: revision, skipSystemRedirect: true }
    );
    return res.data;
  },

  /** Peso de una imagen empaquetada (para comparar con el reemplazo); null si el servidor no lo informa. */
  async pesoImagen(src: string): Promise<number | null> {
    try {
      const res = await fetch(src, { method: 'HEAD' });
      const len = Number(res.headers.get('content-length'));
      return res.ok && Number.isFinite(len) && len > 0 ? len : null;
    } catch {
      return null;
    }
  }
};
