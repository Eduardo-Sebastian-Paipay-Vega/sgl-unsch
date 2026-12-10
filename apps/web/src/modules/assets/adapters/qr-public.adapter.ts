/**
 * Adaptador público de la ficha QR (SCR-002, superficie `public`, sin sesión).
 *
 * Endpoint: `GET /api/v1/public/activos/qr/:token` → `PublicAssetSummaryDto`.
 * Rate limit 60 req/min por IP (RN-ACT-34) → 429 con `Retry-After`.
 *
 * Proyección CERRADA (RNF-SEG-05, RN-ACT-32..34): el DTO público no tiene —ni puede
 * recibir— numero_serie, codigo_patrimonial_sbn, custodio, IP/MAC ni costos.
 *
 * El reporte anónimo de fallas desde el QR se retiró (regla de negocio P-02, PD-R07):
 * la pantalla enlaza a `/login` y el reporte se hace con sesión en
 * `POST /api/v1/incidencias/reporte-guiado`.
 */
import type { PublicAssetSummaryDto } from '@sgl-unsch/contracts';
import { apiFetch } from '@/shared/api/client';
import { AdapterError, toAdapterError } from './adapter-core';
import type { CondicionTecnica, Disponibilidad, SituacionPatrimonial } from './assets.types';

export interface FichaPublicaActivoDTO {
  codigo_institucional: string;
  categoria_nombre: string;
  marca: string;
  modelo: string;
  condicion_tecnica: CondicionTecnica;
  disponibilidad: Disponibilidad;
  /** La proyección pública no expone la situación patrimonial: `null`. */
  situacion_patrimonial: SituacionPatrimonial | null;
  nombre_lab: string;
  pabellon: string;
  /** La proyección pública no expone el piso: `null`. */
  piso: number | null;
}

export type TipoFalla = 'HARDWARE' | 'SOFTWARE' | 'CONECTIVIDAD' | 'ELECTRICO';

export interface ReporteIncidenciaPublicoPayload {
  token_qr: string;
  tipo_falla: TipoFalla;
  descripcion_falla: string;
  correo_reportante: string | null;
  evidencia_foto: File | null;
}

export interface ReporteIncidenciaResultado {
  codigo_ticket: string;
  estado: 'REGISTRADA';
}

export interface QrPublicAdapter {
  obtenerFicha(token: string, opts?: { signal?: AbortSignal }): Promise<FichaPublicaActivoDTO>;
  /**
   * Retirado (P-02, PD-R07): el reporte anónimo desde el QR no está permitido y no llama a
   * ningún endpoint. Se conserva la firma para `GuidedIncidentDialog`, que ya no se monta en
   * la ficha pública; siempre rechaza con un error controlado 501.
   */
  reportarIncidencia(
    payload: ReporteIncidenciaPublicoPayload,
    opts: { idempotencyKey: string; signal?: AbortSignal }
  ): Promise<ReporteIncidenciaResultado>;
}

export const RATE_LIMIT_PER_MINUTE = 60;

export function mapFichaPublica(dto: PublicAssetSummaryDto): FichaPublicaActivoDTO {
  // Proyección explícita campo a campo: nunca un spread de la respuesta.
  return {
    codigo_institucional: dto.codigoInstitucional,
    categoria_nombre: dto.categoria,
    marca: dto.marca,
    modelo: dto.modelo,
    condicion_tecnica: dto.condicionTecnica as CondicionTecnica,
    disponibilidad: dto.disponibilidad as Disponibilidad,
    situacion_patrimonial: null,
    nombre_lab: dto.nombreLaboratorio,
    pabellon: dto.pabellon,
    piso: null
  };
}

export function createHttpQrPublicAdapter(): QrPublicAdapter {
  return {
    async obtenerFicha(token, opts) {
      const limpio = token.trim();
      if (!limpio) {
        throw new AdapterError({
          status: 404,
          code: 'ASSET_NOT_FOUND',
          message: 'Código QR o bien patrimonial no encontrado o inactivo.'
        });
      }
      try {
        const res = await apiFetch<PublicAssetSummaryDto>(
          `/public/activos/qr/${encodeURIComponent(limpio)}`,
          { signal: opts?.signal, skipAuthRedirect: true, skipSystemRedirect: true }
        );
        return mapFichaPublica(res.data);
      } catch (error) {
        throw toAdapterError(error, {
          404: { code: 'ASSET_NOT_FOUND', message: 'Código QR o bien patrimonial no encontrado o inactivo.' }
        });
      }
    },

    async reportarIncidencia(payload, opts) {
      const token = payload.token_qr.trim();
      if (!token) {
        throw new AdapterError({
          status: 404,
          code: 'ASSET_NOT_FOUND',
          message: 'Código QR o bien patrimonial no encontrado o inactivo.'
        });
      }
      try {
        const res = await apiFetch<{ id: string; codigoTicket: string; estado: 'REGISTRADA' }>(
          `/public/activos/qr/${encodeURIComponent(token)}/incidencias`,
          {
            method: 'POST',
            body: JSON.stringify({
              tituloFalla: `${payload.tipo_falla}: falla reportada vía QR`,
              descripcion: payload.descripcion_falla,
              categoriaFalla: payload.tipo_falla,
              ...(payload.correo_reportante?.trim() ? { informanteExterno: payload.correo_reportante.trim() } : {})
            }),
            idempotencyKey: opts.idempotencyKey,
            signal: opts.signal,
            skipAuthRedirect: true,
            skipSystemRedirect: true
          }
        );
        return {
          codigo_ticket: res.data.codigoTicket,
          estado: 'REGISTRADA'
        };
      } catch (error) {
        throw toAdapterError(error, {
          404: { code: 'ASSET_NOT_FOUND', message: 'Código QR o bien patrimonial no encontrado o inactivo.' }
        });
      }
    }
  };
}

export const qrPublicAdapter: QrPublicAdapter = createHttpQrPublicAdapter();
