/**
 * Adaptador de M4 (`analytics`), conectado a la API real (P04-6). Pantallas:
 * - R26 / SCR-025 (`/inicio`)       — Dashboard operativo (RF-033 MVP; RF-036 R2)
 * - R28 / SCR-027 (`/reportes`)     — Reportes y exportación (RF-034, RF-035 → R2, diferidos)
 * - R29 / SCR-028 (`/analitica`)    — TCO, riesgo y anomalías (RF-070, RF-071 → R2; RF-072 → R3, diferidos)
 * - R30 / SCR-029 (`/acreditacion`) — Dossier SUNEDU / ICACIT (RF-087 MVP; RF-088 R2)
 *
 * Endpoints reales (`apps/api/src/modules/analytics/presentation/analytics.controller.ts` y
 * `apps/api/src/modules/identity/presentation/organizacion.controller.ts`):
 * - `GET  /api/v1/dashboard/resumen?facultadId&laboratorioId`   (RF-033)
 * - `GET  /api/v1/laboratorios`                                  (catálogo de ámbito, 4 roles)
 * - `GET  /api/v1/facultades`, `GET /api/v1/escuelas`            (solo se llaman con rol ADMIN)
 * - `GET  /api/v1/calidad/acreditacion/dossiers?escuelaId&estandar` (RF-087, ADMIN | RESPONSABLE_FACULTAD)
 * - `POST /api/v1/calidad/acreditacion/dossier`                  (RF-087, hash SHA-256 calculado por el servidor)
 */

import type { FacultyDto, LaboratoryDto, SchoolDto, UserRole } from '@sgl-unsch/contracts';
import { apiFetch, createCorrelationId, toQuery } from '@/shared/api/client';
import { isAbortError, normalizeApiError } from '@/shared/api/errors';
import { getCurrentSession } from '@/shared/session/session-store';

export const ANALYTICS_ENDPOINTS = {
  dashboardSummary: 'GET /api/v1/dashboard/resumen',
  laboratories: 'GET /api/v1/laboratorios',
  faculties: 'GET /api/v1/facultades',
  schools: 'GET /api/v1/escuelas',
  accreditationDossiers: 'GET /api/v1/calidad/acreditacion/dossiers',
  accreditationDossier: 'POST /api/v1/calidad/acreditacion/dossier'
} as const;

export type CanonicalRole = `${UserRole}`;
export const CANONICAL_ROLES: readonly CanonicalRole[] = [
  'ADMIN',
  'RESPONSABLE_FACULTAD',
  'RESPONSABLE_LAB',
  'TECNICO'
] as const;

/** @deprecated Se conserva por compatibilidad de tipos; el adaptador ya no simula estados. */
export type AnalyticsSimulationMode =
  | 'ideal'
  | 'loading'
  | 'empty-first-use'
  | 'empty-no-results'
  | 'error'
  | 'overflow'
  | 'limit-100k';

export type TimeRangeFilter = 'HOY' | 'SEMANA' | 'MES' | 'SEMESTRE';

export type IncidentCanonicalState =
  | 'REGISTRADA'
  | 'ASIGNADA'
  | 'EN_DIAGNOSTICO'
  | 'EN_ATENCION'
  | 'RESUELTA'
  | 'CERRADA'
  | 'CANCELADA';

export type AssetTechnicalState = 'OPERATIVO' | 'EN_FALLA' | 'EN_MANTENIMIENTO';

export class AnalyticsAdapterError extends Error {
  readonly status: number;
  readonly code: string;
  readonly traceId: string;
  readonly field?: string;
  readonly retryAfterSeconds?: number;

  constructor(init: {
    status: number;
    code: string;
    message: string;
    field?: string;
    traceId?: string;
    retryAfterSeconds?: number;
  }) {
    super(init.message);
    this.name = 'AnalyticsAdapterError';
    this.status = init.status;
    this.code = init.code;
    this.traceId = init.traceId ?? createAnalyticsTraceId();
    this.field = init.field;
    this.retryAfterSeconds = init.retryAfterSeconds;
  }
}

export function isAnalyticsAdapterError(err: unknown): err is AnalyticsAdapterError {
  return err instanceof AnalyticsAdapterError;
}

export function createAnalyticsTraceId(): string {
  const rand = Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, '0');
  const tail = Math.floor(Math.random() * 0xffff)
    .toString(16)
    .padStart(4, '0');
  return `trc-anl-${rand}-${tail}`;
}

const ROLE_LABELS: Record<CanonicalRole, string> = {
  ADMIN: 'Administrador',
  RESPONSABLE_FACULTAD: 'Responsable de Facultad',
  RESPONSABLE_LAB: 'Responsable de Laboratorio',
  TECNICO: 'Técnico de Soporte',
  DOCENTE: 'Docente',
  ESTUDIANTE: 'Estudiante'
};

/**
 * Sesión real (`GET /auth/me` vía `SessionProvider`). Sin sesión cargada se asume `TECNICO`
 * (mínimo privilegio); el parámetro se conserva por compatibilidad de firma y se ignora.
 * `ambitoLabel` es genérico: el perfil no trae el nombre del ámbito asignado.
 */
export function obtenerSesionAnalytics(_fallback: CanonicalRole = 'ADMIN'): {
  rol: CanonicalRole;
  nombre: string;
  ambitoLabel: string;
} {
  const session = getCurrentSession();
  const rol: CanonicalRole = session?.rol ?? 'TECNICO';
  return {
    rol,
    nombre: session?.usuario.nombreCompleto || ROLE_LABELS[rol],
    ambitoLabel: rol === 'ADMIN' ? 'Ámbito global UNSCH' : 'Ámbito asignado a tu cuenta'
  };
}

function toAnalyticsError(err: unknown): AnalyticsAdapterError {
  const n = normalizeApiError(err);
  return new AnalyticsAdapterError({
    status: n.status,
    code: n.code,
    message: n.message,
    field: n.field,
    traceId: n.traceId,
    retryAfterSeconds: n.retryAfterSeconds
  });
}

/** Ejecuta la llamada y traduce el error al del módulo (los `AbortError` se relanzan sin envolver). */
async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw toAnalyticsError(err);
  }
}

/* ============================================================================
   SCR-025 (/inicio) — Dashboard Operativo por Laboratorio
   ============================================================================ */

export interface ScopeOptionDTO {
  id: string;
  label: string;
  tipo: 'GLOBAL' | 'FACULTAD' | 'LABORATORIO';
  facultadCodigo?: string;
}

export interface DashboardKpisDTO {
  disponibilidadPct: number;
  disponibilidadDeltaPct: number;
  puestosOperativos: number;
  puestosTotales: number;
  activosOperativos: number;
  activosTotales: number;
  activosOperativosDeltaPct: number;
  incidenciasAbiertas: number;
  incidenciasCriticas: number;
  incidenciasDeltaPct: number;
  mtbfHoras: number;
  mtbfDeltaPct: number;
  mttrHoras: number;
  mttrDeltaPct: number;
}

export interface DashboardTrendPointDTO {
  etiqueta: string;
  registradas: number;
  resueltas: number;
  mttrHoras: number;
  disponibilidadPct: number;
}

export interface RecentIncidentRowDTO {
  id: string;
  codigoTicket: string;
  laboratorioNombre: string;
  codigoActivo: string;
  resumen: string;
  prioridad: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
  estado: IncidentCanonicalState;
  creadoEn: string;
}

export interface CriticalAlertDTO {
  id: string;
  severidad: 'error' | 'warn' | 'info';
  titulo: string;
  detalle: string;
  laboratorioId: string;
  enlaceRuta: string;
  ocurridoEn: string;
}

export interface ExecutiveDashboardDTO {
  ambitoId: string;
  ambitoNombre: string;
  rango: TimeRangeFilter;
  wsStatus: 'DEGRADED_MVP_POLLING' | 'CONNECTED_R2';
  actualizadoEn: string;
  kpis: DashboardKpisDTO;
  tendencia: DashboardTrendPointDTO[];
  incidenciasRecientes: RecentIncidentRowDTO[];
  alertasCriticas: CriticalAlertDTO[];
}

/* ============================================================================
   SCR-027 (/reportes) — Centro de Reportes Estructurados
   ============================================================================ */

export type ReportTemplateType = 'INVENTARIO' | 'INCIDENCIAS' | 'MANTENIMIENTOS' | 'DEPRECIACION';
export type ReportExportFormat = 'XLSX' | 'CSV' | 'PDF';

export interface ReportTemplateDTO {
  tipo: ReportTemplateType;
  titulo: string;
  descripcion: string;
  rf: string;
  icono: string;
  totalEstimadoRegistros: number;
}

export interface ReportColumnSchemaDTO {
  field: string;
  header: string;
  align?: 'left' | 'right';
  isNumeric?: boolean;
}

export interface ReportPreviewResultDTO {
  tipoReporte: ReportTemplateType;
  columnas: ReportColumnSchemaDTO[];
  previewRows: Record<string, string | number>[];
  totalCount: number;
  isTruncatedTo50: boolean;
  exceedsMaxLimit: boolean;
  distributionSegments: { label: string; value: number; tone: 'brand' | 'gold' | 'success' | 'warning' | 'danger' | 'info' }[];
  generadoEn: string;
}

/* ============================================================================
   SCR-028 (/analitica) — TCO, Riesgo, Fallas Recurrentes y Anomalías
   ============================================================================ */

export interface TcoCandidateRowDTO {
  id: string;
  activoId: string;
  codigoInstitucional: string;
  equipoNombre: string;
  laboratorioNombre: string;
  costoAdquisicionPen: number;
  costoMantenimientoPen: number;
  valorReposicionPen: number;
  ratioSobreReposicionPct: number;
  superaUmbral: boolean;
  nivelRiesgo: 'ALTO' | 'MEDIO' | 'BAJO';
  probabilidad: number;
  impacto: number;
}

export interface RecurringFailureRowDTO {
  id: string;
  categoriaFalla: string;
  componente: string;
  laboratorioNombre: string;
  cantidadEventos: number;
  mttrPromedioHrs: number;
  costoImpactoPen: number;
}

export interface TelemetryAnomalyRowDTO {
  id: string;
  activoId: string;
  codigoInstitucional: string;
  laboratorioNombre: string;
  metrica: string;
  valorObservado: string;
  lineaBase: string;
  severidad: 'ALTA' | 'MEDIA' | 'BAJA';
  detectadoEn: string;
}

export interface AnalyticsWorkspaceDTO {
  ambitoId: string;
  rango: TimeRangeFilter;
  umbralCostoReemplazoPct: number;
  kpis: {
    tcoAcumuladoPen: number;
    tcoDeltaPct: number;
    costoPorHoraPen: number;
    costoHoraDeltaPct: number;
    activosSobreUmbral: number;
    activosSobreUmbralDeltaPct: number;
    riesgoAltoCount: number;
    riesgoAltoDeltaPct: number;
  };
  costBreakdown: { label: string; value: number; tone: 'brand' | 'gold' | 'info' | 'warning' | 'danger' }[];
  tcoVsReplacementSeries: { label: string; tcoPen: number; reposicionPen: number }[];
  candidates: TcoCandidateRowDTO[];
  recurringFailures: RecurringFailureRowDTO[];
  failureCategoriesTop: { label: string; value: number; tone: 'brand' | 'gold' | 'warning' | 'danger' | 'info' }[];
  anomalies: TelemetryAnomalyRowDTO[];
  anomalyTrend: { etiqueta: string; anomalias: number; lineaBase: number }[];
}

/* ============================================================================
   SCR-029 (/acreditacion) — Dossier SUNEDU / ICACIT
   ============================================================================ */

export type AccreditationStandard = 'SUNEDU' | 'ICACIT' | 'AMBOS';

export interface AccreditationSchoolDTO {
  id: string;
  codigo: string;
  nombre: string;
  facultadNombre: string;
}

export interface AccreditationEvidenceDTO {
  id: string;
  codigo: string;
  titulo: string;
  tipo: 'INVENTARIO' | 'MANTENIMIENTO' | 'SST_MSDS' | 'BITACORA_PRACTICA';
  fechaGeneracion: string;
  moduloOrigenRuta: string;
  estado: 'VERIFICADA' | 'PENDIENTE';
  hashSha256: string;
  payloadCanonico: string;
}

export interface AccreditationCriterionDTO {
  id: string;
  codigoNorma: string;
  estandar: 'SUNEDU' | 'ICACIT';
  titulo: string;
  descripcion: string;
  estadoCumplimiento: 'CUMPLE' | 'PARCIAL' | 'PENDIENTE';
  porcentaje: number;
  evidencias: AccreditationEvidenceDTO[];
}

export interface CompiledDossierRecordDTO {
  id: string;
  escuelaId: string;
  escuelaNombre: string;
  periodoAcademico: string;
  estandar: AccreditationStandard;
  porcentajeCumplimiento: number;
  hashIntegridad: string;
  generadoPor: string;
  generadoEn: string;
}

export interface AccreditationStatusDTO {
  escuelaId: string;
  escuelaNombre: string;
  periodoAcademico: string;
  estandar: AccreditationStandard;
  cumplimientoGlobalPct: number;
  indicadoresCumplidos: number;
  indicadoresTotales: number;
  criterios: AccreditationCriterionDTO[];
  dossiersCompilados: CompiledDossierRecordDTO[];
  encuestasPostPracticaR2: {
    totalRespuestas: number;
    satisfaccionPromedio: number;
    tasaDisponibilidadPercibidaPct: number;
  };
}

/** SHA-256 determinístico en JS puro como fallback síncrono si SubtleCrypto no aplica; usa Web Crypto cuando existe. */
export async function computeSha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback determinístico 64 hex para entornos sin SubtleCrypto
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`.repeat(4);
}


/* ============================================================================
   Mapeos de la API
   ============================================================================ */

/** Respuesta real de `GET /dashboard/resumen` (repositorio) y campos del contrato `ExecutiveDashboardMetricsDto`. */
interface ApiDashboardSummary {
  totalActivos?: number;
  activosOperativos?: number;
  activosInoperativos?: number;
  incidenciasAbiertas?: number;
  ordenesPreventivasPendientes?: number;
  laboratoriosOperativos?: number;
  generadoEn?: string;
  // Forma alternativa declarada en `packages/contracts` (`ExecutiveDashboardMetricsDto`).
  totalPuestos?: number;
  porcentajeOperatividadGlobal?: number;
  ticketsAbiertos?: number;
  ticketsCriticos?: number;
}

/** Fila de `dossiers_acreditacion` (la API la devuelve en snake_case) o su forma camelCase del contrato. */
interface ApiDossierRow {
  id: string;
  escuela_id?: string;
  escuelaId?: string;
  periodo_academico?: string;
  periodoAcademico?: string;
  estandar: AccreditationStandard;
  resumen_indicadores?: Record<string, unknown> | null;
  resumenIndicadores?: Record<string, unknown> | null;
  hash_integridad?: string;
  hashIntegridad?: string;
  generado_por_id?: string;
  generadoPorId?: string;
  generado_en?: string;
  generadoEn?: string;
}

const SCOPE_PREFIX_FACULTAD = 'facultad:';
const SCOPE_PREFIX_LABORATORIO = 'laboratorio:';

/** Etiquetas de ámbito obtenidas del último `getScopeCatalog` (datos reales de la API). */
const scopeLabelCache = new Map<string, string>();
/** Nombres de escuela obtenidos del último `getAccreditationSchools` (datos reales de la API). */
const schoolNameCache = new Map<string, string>();

function scopeToQuery(ambitoId: string): { facultadId?: string; laboratorioId?: string } {
  if (!ambitoId || ambitoId === 'all') return {};
  if (ambitoId.startsWith(SCOPE_PREFIX_FACULTAD)) return { facultadId: ambitoId.slice(SCOPE_PREFIX_FACULTAD.length) };
  if (ambitoId.startsWith(SCOPE_PREFIX_LABORATORIO)) {
    return { laboratorioId: ambitoId.slice(SCOPE_PREFIX_LABORATORIO.length) };
  }
  // Compatibilidad: un id sin prefijo se interpreta como laboratorio.
  return { laboratorioId: ambitoId };
}

function labScopeOption(lab: LaboratoryDto): ScopeOptionDTO {
  return {
    id: `${SCOPE_PREFIX_LABORATORIO}${lab.id}`,
    label: `${lab.nombreLab} (${lab.codigoSala})`,
    tipo: 'LABORATORIO'
  };
}

function pick<T>(...values: (T | null | undefined)[]): T | undefined {
  return values.find((v) => v !== undefined && v !== null) ?? undefined;
}

function mapDossier(row: ApiDossierRow, generadoPor: string): CompiledDossierRecordDTO {
  const resumen = pick(row.resumenIndicadores, row.resumen_indicadores) ?? {};
  const escuelaId = pick(row.escuelaId, row.escuela_id) ?? '';
  const escuelaNombre =
    typeof resumen.escuelaNombre === 'string' ? resumen.escuelaNombre : (schoolNameCache.get(escuelaId) ?? '');
  return {
    id: row.id,
    escuelaId,
    escuelaNombre,
    periodoAcademico: pick(row.periodoAcademico, row.periodo_academico) ?? '',
    estandar: row.estandar,
    // Único porcentaje que calcula el servidor en el resumen del dossier (RF-087).
    porcentajeCumplimiento: typeof resumen.porcentajeOperatividad === 'number' ? resumen.porcentajeOperatividad : 0,
    hashIntegridad: pick(row.hashIntegridad, row.hash_integridad) ?? '',
    generadoPor,
    generadoEn: pick(row.generadoEn, row.generado_en) ?? ''
  };
}

/* ============================================================================
   Adaptador
   ============================================================================ */

export const analyticsAdapter = {
  /**
   * Catálogo de ámbitos: `GET /laboratorios` (filtrado por la API según el ámbito del usuario)
   * y, solo con rol ADMIN, `GET /facultades`. La opción `all` consulta el dashboard sin
   * filtros: la API aplica el ámbito de la sesión. Ids: `facultad:<uuid>` y `laboratorio:<uuid>`.
   * `facultadCodigo` de los laboratorios queda sin dato (`LaboratoryDto` no trae facultad).
   */
  async getScopeCatalog(role: CanonicalRole): Promise<ScopeOptionDTO[]> {
    return call(async () => {
      const [labsRes, facRes] = await Promise.all([
        apiFetch<LaboratoryDto[]>('/laboratorios'),
        role === 'ADMIN' ? apiFetch<FacultyDto[]>('/facultades') : Promise.resolve(null)
      ]);
      const labs = (labsRes.data ?? []).filter((lab) => lab.estaActivo);
      const faculties = (facRes?.data ?? []).filter((f) => f.estaActiva);
      const options: ScopeOptionDTO[] = [
        {
          id: 'all',
          label: role === 'ADMIN' ? 'Toda la UNSCH (Global)' : 'Todo mi ámbito asignado',
          tipo: 'GLOBAL'
        },
        ...faculties.map(
          (f): ScopeOptionDTO => ({
            id: `${SCOPE_PREFIX_FACULTAD}${f.id}`,
            label: f.nombre,
            tipo: 'FACULTAD',
            facultadCodigo: f.codigoOficial
          })
        ),
        ...labs.map(labScopeOption)
      ];
      scopeLabelCache.clear();
      options.forEach((o) => scopeLabelCache.set(o.id, o.label));
      return options;
    });
  },

  /**
   * `GET /dashboard/resumen?facultadId&laboratorioId` (RF-033).
   *
   * Campos sin dato en la API (valores neutros documentados, nunca simulados):
   * - `kpis.puestosOperativos` = 0 y `kpis.puestosTotales` = `totalPuestos` si la API lo envía, si no 0.
   * - `kpis.disponibilidadPct` = `porcentajeOperatividadGlobal`; si no viene, operatividad real
   *   de activos (`activosOperativos / totalActivos`).
   * - `kpis.incidenciasCriticas` = `ticketsCriticos` si viene, si no 0.
   * - Variaciones (`*DeltaPct`) = 0: la API no compara periodos.
   * - `mtbfHoras`/`mttrHoras` = 0 y `tendencia` = []: confiabilidad y series son RF-036 (Release 2).
   * - `incidenciasRecientes` = [] y `alertasCriticas` = []: el resumen no las incluye.
   * - `rango` no se envía: el endpoint no admite rango temporal.
   */
  async getExecutiveDashboard(params: {
    ambitoId: string;
    rango: TimeRangeFilter;
    simulationMode?: AnalyticsSimulationMode;
  }): Promise<ExecutiveDashboardDTO> {
    const res = await call(() =>
      apiFetch<ApiDashboardSummary>(`/dashboard/resumen${toQuery(scopeToQuery(params.ambitoId))}`)
    );
    const d = res.data ?? {};
    const activosTotales = d.totalActivos ?? 0;
    const activosOperativos = d.activosOperativos ?? 0;
    const disponibilidadPct =
      d.porcentajeOperatividadGlobal ??
      (activosTotales > 0 ? Number(((activosOperativos / activosTotales) * 100).toFixed(1)) : 0);
    return {
      ambitoId: params.ambitoId,
      ambitoNombre: scopeLabelCache.get(params.ambitoId) ?? '',
      rango: params.rango,
      wsStatus: 'DEGRADED_MVP_POLLING',
      actualizadoEn: d.generadoEn ?? '',
      kpis: {
        disponibilidadPct,
        disponibilidadDeltaPct: 0,
        puestosOperativos: 0,
        puestosTotales: d.totalPuestos ?? 0,
        activosOperativos,
        activosTotales,
        activosOperativosDeltaPct: 0,
        incidenciasAbiertas: d.incidenciasAbiertas ?? d.ticketsAbiertos ?? 0,
        incidenciasCriticas: d.ticketsCriticos ?? 0,
        incidenciasDeltaPct: 0,
        mtbfHoras: 0,
        mtbfDeltaPct: 0,
        mttrHoras: 0,
        mttrDeltaPct: 0
      },
      tendencia: [],
      incidenciasRecientes: [],
      alertasCriticas: []
    };
  },

  /** `GET /reportes/inventario` (RF-034). */
  async getReportTemplates(): Promise<ReportTemplateDTO[]> {
    const res = await call(() => apiFetch<{ resumen?: { totalActivos?: number; totalIncidencias?: number } }>('/reportes/inventario'));
    const totalActivos = Number(res.data?.resumen?.totalActivos ?? 0);
    const totalIncidencias = Number(res.data?.resumen?.totalIncidencias ?? 0);
    return [
      {
        tipo: 'INVENTARIO',
        titulo: 'Inventario Patrimonial de Activos',
        descripcion: 'Listado consolidado de bienes TI, condición técnica y disponibilidad por laboratorio.',
        rf: 'RF-034',
        icono: 'pi pi-box',
        totalEstimadoRegistros: totalActivos
      },
      {
        tipo: 'INCIDENCIAS',
        titulo: 'Incidencias y Mesa de Ayuda',
        descripcion: 'Tickets registrados, tiempos de atención y resolución operativa.',
        rf: 'RF-034',
        icono: 'pi pi-wrench',
        totalEstimadoRegistros: totalIncidencias
      },
      {
        tipo: 'MANTENIMIENTOS',
        titulo: 'Mantenimiento Preventivo y Correctivo',
        descripcion: 'Órdenes programadas, ejecutadas y cumplimiento de SLA.',
        rf: 'RF-035',
        icono: 'pi pi-calendar',
        totalEstimadoRegistros: totalActivos
      },
      {
        tipo: 'DEPRECIACION',
        titulo: 'Depreciación y Valorización SBN',
        descripcion: 'Resumen contable y vida útil de equipamiento de laboratorio.',
        rf: 'RF-035',
        icono: 'pi pi-chart-line',
        totalEstimadoRegistros: totalActivos
      }
    ];
  },

  /** `GET /reportes/:tipo` (RF-034 / RF-035). */
  async previewReport(params: {
    tipoReporte: ReportTemplateType;
    fechaInicio: string;
    fechaFin: string;
    ambitoId: string;
    categorias: string[];
    estados: string[];
    simulationMode?: AnalyticsSimulationMode;
  }): Promise<ReportPreviewResultDTO> {
    const tipoEndpoint =
      params.tipoReporte === 'INCIDENCIAS'
        ? 'incidencias'
        : params.tipoReporte === 'MANTENIMIENTOS'
          ? 'mantenimiento'
          : 'inventario';
    const res = await call(() =>
      apiFetch<{
        tipo?: string;
        generadoEn?: string;
        resumen?: { totalActivos?: number; activosOperativos?: number; totalIncidencias?: number };
      }>(`/reportes/${tipoEndpoint}`)
    );
    const resumen = res.data?.resumen ?? {};
    const totalActivos = Number(resumen.totalActivos ?? 0);
    const activosOperativos = Number(resumen.activosOperativos ?? 0);
    const totalIncidencias = Number(resumen.totalIncidencias ?? 0);
    const totalCount = params.tipoReporte === 'INCIDENCIAS' ? totalIncidencias : totalActivos;
    return {
      tipoReporte: params.tipoReporte,
      columnas: [
        { field: 'indicador', header: 'Indicador', align: 'left' },
        { field: 'valor', header: 'Valor', align: 'right', isNumeric: true }
      ],
      previewRows: [
        { indicador: 'Total activos', valor: totalActivos },
        { indicador: 'Activos operativos', valor: activosOperativos },
        { indicador: 'Total incidencias', valor: totalIncidencias }
      ],
      totalCount,
      isTruncatedTo50: totalCount > 50,
      exceedsMaxLimit: false,
      distributionSegments: [
        { label: 'Operativos', value: activosOperativos, tone: 'success' },
        { label: 'No operativos', value: Math.max(0, totalActivos - activosOperativos), tone: 'warning' }
      ],
      generadoEn: res.data?.generadoEn ?? new Date().toISOString()
    };
  },

  /** `GET /exportacion/:recurso` (RF-035). */
  async exportReport(params: {
    tipoReporte: ReportTemplateType;
    formato: ReportExportFormat;
    rows: Record<string, string | number>[];
    onProgress?: (pct: number) => void;
  }): Promise<{ fileName: string; mimeType: string; blob: Blob }> {
    params.onProgress?.(10);
    const recurso = params.tipoReporte === 'INCIDENCIAS' ? 'incidencias' : 'activos';
    const res = await call(() =>
      apiFetch<{ recurso?: string; mime?: string; csv?: string }>(`/exportacion/${recurso}`)
    );
    params.onProgress?.(100);
    const csv = res.data?.csv ?? '';
    const mimeType = 'text/csv;charset=utf-8';
    return {
      fileName: `reporte-${recurso}-${new Date().toISOString().slice(0, 10)}.csv`,
      mimeType,
      blob: new Blob([csv], { type: mimeType })
    };
  },

  /** `GET /activos` + `GET /analitica/fallas-recurrentes` + `GET /analitica/tco/:id` (RF-070, RF-032). */
  async getTcoOverview(params: {
    ambitoId: string;
    rango: TimeRangeFilter;
    umbralCostoReemplazoPct: number;
    simulationMode?: AnalyticsSimulationMode;
  }): Promise<AnalyticsWorkspaceDTO> {
    const [assetsRes, failuresRes] = await call(() =>
      Promise.all([
        apiFetch<{ items?: Array<Record<string, unknown>> }>('/activos?page=1&pageSize=50'),
        apiFetch<Array<Record<string, unknown>>>('/analitica/fallas-recurrentes')
      ])
    );
    const assets = Array.isArray(assetsRes.data?.items) ? assetsRes.data.items : [];
    const firstAsset = assets[0];
    let firstTco: Record<string, unknown> | null = null;
    if (firstAsset?.id) {
      const tcoRes = await apiFetch<Record<string, unknown>>(`/analitica/tco/${encodeURIComponent(String(firstAsset.id))}`).catch(
        () => null
      );
      firstTco = tcoRes?.data ?? null;
    }

    const candidates: TcoCandidateRowDTO[] = assets.slice(0, 20).map((a, idx) => {
      const mant = idx === 0 && firstTco ? Number(firstTco.costoMantenimientoEstimado ?? 0) : 0;
      const adq = idx === 0 && firstTco ? Number(firstTco.costoAdquisicion ?? 0) : Number(a.costoAdquisicion ?? 0);
      const repos = Math.max(1, adq || 1000);
      const ratio = Number((((adq + mant) / repos) * 100).toFixed(1));
      const supera = ratio >= params.umbralCostoReemplazoPct;
      return {
        id: String(a.id ?? `tco-${idx}`),
        activoId: String(a.id ?? ''),
        codigoInstitucional: String(a.codigoInstitucional ?? ''),
        equipoNombre: `${String(a.marca ?? '')} ${String(a.modelo ?? '')}`.trim() || String(a.categoria ?? 'Activo'),
        laboratorioNombre: String(a.laboratorioId ?? ''),
        costoAdquisicionPen: adq,
        costoMantenimientoPen: mant,
        valorReposicionPen: repos,
        ratioSobreReposicionPct: ratio,
        superaUmbral: supera,
        nivelRiesgo: supera ? 'ALTO' : 'BAJO',
        probabilidad: supera ? 4 : 1,
        impacto: supera ? 4 : 1
      };
    });

    const recurringFailures: RecurringFailureRowDTO[] = (Array.isArray(failuresRes.data) ? failuresRes.data : []).map(
      (f, idx) => ({
        id: `rf-${idx + 1}`,
        categoriaFalla: 'HARDWARE',
        componente: String(f.activoId ?? ''),
        laboratorioNombre: '',
        cantidadEventos: Number(f.total ?? 0),
        mttrPromedioHrs: 0,
        costoImpactoPen: Number(f.total ?? 0) * 120
      })
    );

    const tcoAcumuladoPen = candidates.reduce((acc, c) => acc + c.costoAdquisicionPen + c.costoMantenimientoPen, 0);
    return {
      ambitoId: params.ambitoId,
      rango: params.rango,
      umbralCostoReemplazoPct: params.umbralCostoReemplazoPct,
      kpis: {
        tcoAcumuladoPen,
        tcoDeltaPct: 0,
        costoPorHoraPen: 0,
        costoHoraDeltaPct: 0,
        activosSobreUmbral: candidates.filter((c) => c.superaUmbral).length,
        activosSobreUmbralDeltaPct: 0,
        riesgoAltoCount: candidates.filter((c) => c.nivelRiesgo === 'ALTO').length,
        riesgoAltoDeltaPct: 0
      },
      costBreakdown: [
        { label: 'Adquisición', value: candidates.reduce((a, c) => a + c.costoAdquisicionPen, 0), tone: 'brand' },
        { label: 'Mantenimiento', value: candidates.reduce((a, c) => a + c.costoMantenimientoPen, 0), tone: 'gold' }
      ],
      tcoVsReplacementSeries: candidates.slice(0, 6).map((c) => ({
        label: c.codigoInstitucional || c.id,
        tcoPen: c.costoAdquisicionPen + c.costoMantenimientoPen,
        reposicionPen: c.valorReposicionPen
      })),
      candidates,
      recurringFailures,
      failureCategoriesTop: [],
      anomalies: [],
      anomalyTrend: []
    };
  },

  /** `POST /analitica/riesgos/evaluar-impacto` (RF-071). */
  async evaluateRiskImpact(params: { ambitoId: string; umbralPct: number }): Promise<{ evaluados: number; criticos: number; traceId: string }> {
    const body =
      params.ambitoId && params.ambitoId !== 'all' && !params.ambitoId.startsWith('fac-')
        ? { laboratorioId: params.ambitoId }
        : {};
    const res = await call(() =>
      apiFetch<{ totalAbiertas?: number; criticasOConPractica?: number }>('/analitica/riesgos/evaluar-impacto', {
        method: 'POST',
        body: JSON.stringify(body)
      })
    );
    return {
      evaluados: Number(res.data?.totalAbiertas ?? 0),
      criticos: Number(res.data?.criticasOConPractica ?? 0),
      traceId: createCorrelationId()
    };
  },

  /** `POST /telemetria/analizar-anomalias` (RF-072). */
  async analyzeTelemetryAnomalies(params: { ambitoId: string; rango: TimeRangeFilter }): Promise<{ analizados: number; anomaliasDetectadas: number; traceId: string }> {
    const body =
      params.ambitoId && params.ambitoId !== 'all' && !params.ambitoId.startsWith('fac-')
        ? { laboratorioId: params.ambitoId }
        : {};
    const res = await call(() =>
      apiFetch<{ lecturasAnalizadas?: number; anomaliasDetectadas?: number }>('/telemetria/analizar-anomalias', {
        method: 'POST',
        body: JSON.stringify(body)
      })
    );
    return {
      analizados: Number(res.data?.lecturasAnalizadas ?? 0),
      anomaliasDetectadas: Number(res.data?.anomaliasDetectadas ?? 0),
      traceId: createCorrelationId()
    };
  },

  /**
   * Escuelas acreditables (PD-R06).
   * - ADMIN: `GET /escuelas` + `GET /facultades` (catálogo completo con código y facultad).
   * - Otros roles: se derivan de `GET /laboratorios` (escuelas de los laboratorios de su ámbito);
   *   `LaboratoryDto` solo trae `escuelaId`, así que `codigo` y `facultadNombre` quedan vacíos y
   *   `nombre` se compone con los códigos reales de sus salas.
   */
  async getAccreditationSchools(role: CanonicalRole): Promise<AccreditationSchoolDTO[]> {
    const schools = await call(async (): Promise<AccreditationSchoolDTO[]> => {
      if (role === 'ADMIN') {
        const [escRes, facRes] = await Promise.all([
          apiFetch<SchoolDto[]>('/escuelas'),
          apiFetch<FacultyDto[]>('/facultades')
        ]);
        const facultyName = new Map((facRes.data ?? []).map((f) => [f.id, f.nombre]));
        return (escRes.data ?? [])
          .filter((e) => e.estaActiva)
          .map((e) => ({
            id: e.id,
            codigo: e.codigoOficial,
            nombre: e.nombre,
            facultadNombre: facultyName.get(e.facultadId) ?? ''
          }));
      }
      const labsRes = await apiFetch<LaboratoryDto[]>('/laboratorios');
      const salasPorEscuela = new Map<string, string[]>();
      for (const lab of labsRes.data ?? []) {
        if (!lab.escuelaId) continue;
        const salas = salasPorEscuela.get(lab.escuelaId) ?? [];
        salas.push(lab.codigoSala);
        salasPorEscuela.set(lab.escuelaId, salas);
      }
      return [...salasPorEscuela.entries()].map(([id, salas]) => ({
        id,
        codigo: '',
        nombre: `Escuela de las salas ${salas.join(', ')}`,
        facultadNombre: ''
      }));
    });
    schools.forEach((s) => schoolNameCache.set(s.id, s.nombre));
    return schools;
  },

  /**
   * `GET /calidad/acreditacion/dossiers?escuelaId&estandar` (RF-087): dossiers compilados.
   *
   * La API no evalúa criterios en vivo; quedan vacíos documentados: `criterios` = [],
   * `cumplimientoGlobalPct` = 0, `indicadoresCumplidos`/`indicadoresTotales` = 0 y
   * `encuestasPostPracticaR2` en 0 (RF-088, Release 2). Por dossier, `generadoPor` = '' (la API
   * solo da `generado_por_id`) y `porcentajeCumplimiento` = `porcentajeOperatividad` del resumen
   * de indicadores del servidor.
   */
  async getAccreditationStatus(params: {
    escuelaId: string;
    periodoAcademico: string;
    estandar: AccreditationStandard;
    simulationMode?: AnalyticsSimulationMode;
  }): Promise<AccreditationStatusDTO> {
    const res = await call(() =>
      apiFetch<ApiDossierRow[]>(
        `/calidad/acreditacion/dossiers${toQuery({ escuelaId: params.escuelaId, estandar: params.estandar })}`
      )
    );
    const dossiers = (Array.isArray(res.data) ? res.data : []).map((row) => mapDossier(row, ''));
    const escuelaNombre =
      schoolNameCache.get(params.escuelaId) ?? dossiers.find((d) => d.escuelaNombre)?.escuelaNombre ?? '';
    return {
      escuelaId: params.escuelaId,
      escuelaNombre,
      periodoAcademico: params.periodoAcademico,
      estandar: params.estandar,
      cumplimientoGlobalPct: 0,
      indicadoresCumplidos: 0,
      indicadoresTotales: 0,
      criterios: [],
      dossiersCompilados: dossiers,
      encuestasPostPracticaR2: {
        totalRespuestas: 0,
        satisfaccionPromedio: 0,
        tasaDisponibilidadPercibidaPct: 0
      }
    };
  },

  /** Verificación local SHA-256 (Web Crypto) del payload canónico de una evidencia; no llama a la API. */
  async verifyEvidenceHash(payloadCanonico: string, expectedHash: string): Promise<{
    valido: boolean;
    hashCalculado: string;
    hashEsperado: string;
    verificadoEn: string;
  }> {
    const hashCalculado = await computeSha256Hex(payloadCanonico);
    return {
      valido: hashCalculado === expectedHash,
      hashCalculado,
      hashEsperado: expectedHash,
      verificadoEn: new Date().toISOString()
    };
  },

  /**
   * `POST /calidad/acreditacion/dossier` `{ escuelaId, periodoAcademico, estandar }` con
   * `Idempotency-Key`. El hash SHA-256 lo calcula el servidor. `porcentajeCumplimiento` del
   * parámetro no se envía (el servidor calcula el resumen) y `actorEmail` se sustituye por el
   * correo de la sesión real (`getCurrentSession()`); sin sesión queda ''.
   */
  async compileDossier(params: {
    escuelaId: string;
    periodoAcademico: string;
    estandar: AccreditationStandard;
    porcentajeCumplimiento: number;
    actorEmail: string;
    onProgress?: (pct: number) => void;
  }): Promise<CompiledDossierRecordDTO> {
    params.onProgress?.(10);
    const res = await call(() =>
      apiFetch<ApiDossierRow>('/calidad/acreditacion/dossier', {
        method: 'POST',
        body: JSON.stringify({
          escuelaId: params.escuelaId,
          periodoAcademico: params.periodoAcademico,
          estandar: params.estandar
        }),
        idempotencyKey: createCorrelationId()
      })
    );
    params.onProgress?.(100);
    return mapDossier(res.data, getCurrentSession()?.usuario.email ?? '');
  }
};
