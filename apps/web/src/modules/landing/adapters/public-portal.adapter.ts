/**
 * Adaptador del Portal Público (R01, SCR-001 `/`), conectado a la API real (P04-6).
 *
 * Endpoints (`apps/api/src/modules/analytics/presentation/public-portal.controller.ts`, `@Public()`):
 * - `GET /api/v1/public/estadisticas`  — agregados públicos sin PII.
 * - `GET /api/v1/public/laboratorios`  — catálogo público de laboratorios sin PII (no admite filtros).
 *
 * Las llamadas usan `skipAuthRedirect: true`: el portal es anónimo y un 401 nunca debe
 * redirigir a `/login`.
 *
 * Cumplimiento Ley N.º 29733 y RN-ACT-32..34: el DTO es cerrado y de solo lectura; nunca
 * incluye IP, MAC, series, costos patrimoniales ni custodios.
 */
import { apiFetch } from '@/shared/api/client';
import { isAbortError, normalizeApiError } from '@/shared/api/errors';

/** @deprecated Se conserva por compatibilidad de tipos; el adaptador ya no simula estados. */
export type PublicUiSimulationMode = 'ideal' | 'loading' | 'empty-first-use' | 'error';

export interface PublicFacultyOptionDTO {
  id: string;
  codigo_oficial: string;
  nombre: string;
}

export interface PublicLabSummaryDTO {
  id: string;
  codigo_sala: string;
  nombre_lab: string;
  facultad_id: string;
  facultad_codigo: string;
  facultad_nombre: string;
  escuela_nombre: string;
  pabellon: string;
  piso: string;
  capacidad_puestos: number;
  puestos_operativos: number;
  tipo_ambiente: 'LABORATORIO' | 'DEPOSITO';
  es_multidisciplinario: boolean;
}

export interface PublicPortalStatsDTO {
  total_facultades_activas: number;
  total_laboratorios_activos: number;
  total_puestos_operativos: number;
  disponibilidad_promedio_pct: number;
  ultima_actualizacion_iso: string;
}

export interface PublicLabQueryParams {
  facultad_filtro?: string | null;
  termino_busqueda?: string;
  /** Ignorado: el adaptador ya no simula estados (PD-R01). */
  mode?: PublicUiSimulationMode;
}

export interface PublicPortalPayloadDTO {
  stats: PublicPortalStatsDTO;
  facultades: PublicFacultyOptionDTO[];
  laboratorios: PublicLabSummaryDTO[];
  total: number;
}

export class PublicPortalAdapterError extends Error {
  public readonly statusCode: number;
  public readonly traceId: string;
  /** Código estable de negocio (RFC 9457 `code`). */
  public readonly code: string;
  public readonly retryAfterSeconds?: number;

  constructor(
    message: string,
    statusCode = 502,
    traceId = 'TRC-PUB-502-UNSCH',
    code = 'INTERNAL',
    retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'PublicPortalAdapterError';
    this.statusCode = statusCode;
    this.traceId = traceId;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  /** Alias de `statusCode` para homogeneizar con el resto de adaptadores. */
  get status(): number {
    return this.statusCode;
  }
}

/** Respuesta real de `GET /public/estadisticas` (repositorio) y forma del contrato `PublicPortalStatsDto`. */
interface ApiPublicStats {
  totalLaboratoriosOperativos?: number;
  totalActivosOperativos?: number;
  aforoInstitucionalTotal?: number;
  actualizadoEn?: string;
  // Forma alternativa declarada en `packages/contracts` (`PublicPortalStatsDto`).
  totalLaboratorios?: number;
  totalActivos?: number;
  porcentajeOperatividad?: number;
}

/** `PublicLaboratoryProjection` de `analytics.policies.ts`. */
interface ApiPublicLab {
  id: string;
  codigoSala: string;
  nombreLab: string;
  pabellon: string;
  piso: string;
  capacidadPuestos: number;
  estaActivo: boolean;
}

function toAdapterError(err: unknown): PublicPortalAdapterError {
  const n = normalizeApiError(err);
  return new PublicPortalAdapterError(n.message, n.status, n.traceId, n.code, n.retryAfterSeconds);
}

function mapLab(lab: ApiPublicLab): PublicLabSummaryDTO {
  return {
    id: lab.id,
    codigo_sala: lab.codigoSala,
    nombre_lab: lab.nombreLab,
    // La proyección pública no expone facultad ni escuela: quedan vacías.
    facultad_id: '',
    facultad_codigo: '',
    facultad_nombre: '',
    escuela_nombre: '',
    pabellon: lab.pabellon,
    piso: lab.piso,
    capacidad_puestos: lab.capacidadPuestos,
    // La API no publica puestos operativos por sala: 0 = sin dato publicado.
    puestos_operativos: 0,
    // El catálogo público es de laboratorios y no publica `tipo_ambiente`.
    tipo_ambiente: 'LABORATORIO',
    es_multidisciplinario: false
  };
}

export interface PublicPortalAdapter {
  /**
   * Consulta combinada de KPIs públicos (`GET /api/v1/public/estadisticas`) y directorio
   * público de laboratorios (`GET /api/v1/public/laboratorios`).
   *
   * Campos sin dato en la API (valores neutros, nunca inventados):
   * - `stats.total_facultades_activas` = 0 y `facultades` = [] — la API pública no publica
   *   facultades; por eso `facultad_filtro` no se puede aplicar y se ignora.
   * - `stats.disponibilidad_promedio_pct` = `porcentajeOperatividad` si la API lo envía; si no, 0.
   * - `stats.total_puestos_operativos` = `aforoInstitucionalTotal` (capacidad de las salas activas).
   * - Por laboratorio: `facultad_*`, `escuela_nombre` = '', `puestos_operativos` = 0,
   *   `es_multidisciplinario` = false, `tipo_ambiente` = 'LABORATORIO'.
   * - Solo se listan las salas con `estaActivo = true`. `termino_busqueda` se aplica en cliente
   *   sobre código, nombre y pabellón.
   */
  consultarDirectorioPublico(params?: PublicLabQueryParams): Promise<PublicPortalPayloadDTO>;
}

export const publicPortalAdapter: PublicPortalAdapter = {
  async consultarDirectorioPublico(params: PublicLabQueryParams = {}): Promise<PublicPortalPayloadDTO> {
    let statsRaw: ApiPublicStats;
    let labsRaw: ApiPublicLab[];
    try {
      const [statsRes, labsRes] = await Promise.all([
        apiFetch<ApiPublicStats>('/public/estadisticas', { skipAuthRedirect: true }),
        apiFetch<ApiPublicLab[]>('/public/laboratorios', { skipAuthRedirect: true })
      ]);
      statsRaw = statsRes.data ?? {};
      labsRaw = Array.isArray(labsRes.data) ? labsRes.data : [];
    } catch (err) {
      if (isAbortError(err)) throw err;
      throw toAdapterError(err);
    }

    const activos = labsRaw.filter((lab) => lab.estaActivo).map(mapLab);
    const q = (params.termino_busqueda ?? '').trim().toLowerCase();
    const filtrados = q
      ? activos.filter(
          (lab) =>
            lab.codigo_sala.toLowerCase().includes(q) ||
            lab.nombre_lab.toLowerCase().includes(q) ||
            lab.pabellon.toLowerCase().includes(q)
        )
      : activos;

    return {
      stats: {
        total_facultades_activas: 0,
        total_laboratorios_activos: statsRaw.totalLaboratoriosOperativos ?? statsRaw.totalLaboratorios ?? activos.length,
        total_puestos_operativos: statsRaw.aforoInstitucionalTotal ?? 0,
        disponibilidad_promedio_pct: statsRaw.porcentajeOperatividad ?? 0,
        ultima_actualizacion_iso: statsRaw.actualizadoEn ?? ''
      },
      facultades: [],
      laboratorios: filtrados,
      total: filtrados.length
    };
  }
};
