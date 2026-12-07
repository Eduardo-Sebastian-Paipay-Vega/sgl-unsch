/**
 * Adaptador DTO tipado para SCR-017 (`/incidencias`, R18) y SCR-018 (`/incidencias/[id]`, R19).
 * Endpoints reales (`apps/api/src/modules/support/presentation/incidencias.controller.ts`):
 *   - GET    /api/v1/incidencias                     (listar, KPIs por conteo)
 *   - POST   /api/v1/incidencias                     (registrar, Idempotency-Key)
 *   - GET    /api/v1/incidencias/:id                 (detalle + ETag)
 *   - PATCH  /api/v1/incidencias/:id/asignacion      (If-Match)
 *   - PATCH  /api/v1/incidencias/:id/diagnostico     (If-Match)
 *   - PATCH  /api/v1/incidencias/:id/estado          (If-Match; cancelación y demás transiciones)
 *   - POST   /api/v1/mantenimientos                  (correctivo, Idempotency-Key)
 * Diferidos: evidencias (RF-020, R2) y conformidad (RF-045, R2).
 *
 * Estados canónicos estrictos (`docs/requirements/modelos-estado.md` §2):
 *   REGISTRADA -> ASIGNADA -> EN_DIAGNOSTICO -> EN_ATENCION -> RESUELTA -> CERRADA
 *   (o RESUELTA -> EN_ATENCION por disconformidad; o -> CANCELADA con motivo).
 */

import type { IncidentSummaryDto, PaginatedResult } from '@sgl-unsch/contracts';
import { apiFetch, apiFetchWithMeta, toQuery } from '@/shared/api/client';
import {
  type AssetRef,
  type CondicionTecnicaActivo,
  type LabRef,
  type SupportRole,
  createIdempotencyKey,
  fetchAssetIndex,
  fetchLabIndex,
  readNumber,
  readOptionalString,
  readString,
  resolveUserName,
  supportCall
} from './support-core';

export type IncidentStatus =
  | 'REGISTRADA'
  | 'ASIGNADA'
  | 'EN_DIAGNOSTICO'
  | 'EN_ATENCION'
  | 'RESUELTA'
  | 'CERRADA'
  | 'CANCELADA';

export type IncidentPriority = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';

export type IncidentCategory =
  | 'HARDWARE'
  | 'SOFTWARE'
  | 'RED'
  | 'ELECTRICA'
  | 'INSTRUMENTAL'
  | 'OTRA';

export interface TicketIncidenciaDTO {
  id: string;
  codigoTicket: string;
  activoId: string;
  codigoPatrimonial: string;
  activoDenominacion: string;
  /** Condición real leída de `GET /activos/{id}`; `null` si no se pudo resolver. */
  activoCondicionTecnica: CondicionTecnicaActivo | null;
  laboratorioId: string;
  laboratorioCodigo: string;
  laboratorioNombre: string;
  reportadoPorId: string;
  reportadoPorNombre: string;
  tecnicoAsignadoId?: string;
  tecnicoAsignadoNombre?: string;
  tituloFalla: string;
  descripcion: string;
  categoriaFalla: IncidentCategory;
  prioridad: IncidentPriority;
  severidadReportada: IncidentPriority;
  afectaPracticaEnCurso: boolean;
  estado: IncidentStatus;
  motivoCancelacion?: string;
  observacionReapertura?: string;
  fechaCreacion: string;
  fechaResolucion?: string;
  fechaCierre?: string;
  actualizadoEn: string;
  version: number;
}

export interface DiagnosticoIncidenciaDTO {
  id: string;
  incidenciaId: string;
  tecnicoId: string;
  tecnicoNombre: string;
  causaRaiz: string;
  accionPropuesta: string;
  tiempoEstimadoMinutos: number;
  requiereRepuestos: boolean;
  detalleRepuestos?: string;
  registradoEn: string;
}

export interface MantenimientoCorrectivoDTO {
  id: string;
  incidenciaId: string;
  activoId: string;
  tecnicoId: string;
  tecnicoNombre: string;
  accionesRealizadas: string;
  resultado: 'EXITOSO' | 'FALLIDO';
  observaciones?: string;
  duracionMinutos: number;
  ejecutadoEn: string;
}

export interface EvidenciaIncidenciaDTO {
  id: string;
  incidenciaId: string;
  nombreArchivo: string;
  tipoMime: 'image/jpeg' | 'image/png' | 'application/pdf';
  tamanoBytes: number;
  urlPreview: string;
  subidoPorNombre: string;
  subidoEn: string;
  descripcion?: string;
}

export interface TimelineEventoDTO {
  id: string;
  tipo: 'CREACION' | 'ASIGNACION' | 'DIAGNOSTICO' | 'CORRECTIVO' | 'EVIDENCIA' | 'CONFORMIDAD' | 'REAPERTURA' | 'CANCELACION';
  titulo: string;
  detalle: string;
  actorNombre: string;
  actorRol: string;
  estadoResultante: IncidentStatus;
  fecha: string;
}

export interface TicketDetalle360DTO {
  ticket: TicketIncidenciaDTO;
  diagnosticos: DiagnosticoIncidenciaDTO[];
  correctivos: MantenimientoCorrectivoDTO[];
  evidencias: EvidenciaIncidenciaDTO[];
  timeline: TimelineEventoDTO[];
}

export interface IncidentKpiSummaryDTO {
  registradas: number;
  enAtencion: number;
  criticas: number;
  resueltasPorCerrar: number;
}

export interface ListIncidentsParams {
  page: number;
  pageSize: number;
  q?: string;
  estado?: IncidentStatus | null;
  prioridad?: IncidentPriority | null;
  categoria?: IncidentCategory | null;
  laboratorioId?: string | null;
}

export interface CreateIncidentPayload {
  laboratorioId: string;
  activoId: string;
  tituloFalla: string;
  descripcion: string;
  categoriaFalla: IncidentCategory;
  severidadReportada: IncidentPriority;
  afectaPracticaEnCurso: boolean;
  idempotencyKey?: string;
}

export interface AssignTechnicianPayload {
  tecnicoId: string;
  version: number;
}

export interface RecordDiagnosticPayload {
  causaRaiz: string;
  accionPropuesta: string;
  tiempoEstimadoMinutos: number;
  requiereRepuestos: boolean;
  detalleRepuestos?: string;
  version: number;
}

export interface RecordCorrectivePayload {
  accionesRealizadas: string;
  resultado: 'EXITOSO' | 'FALLIDO';
  duracionMinutos: number;
  observaciones?: string;
  version: number;
}

export interface ConformityDecisionPayload {
  decision: 'APROBAR_CIERRE' | 'REABRIR';
  observacionReapertura?: string;
  version: number;
}

export interface CancelIncidentPayload {
  motivoCancelacion: string;
  version: number;
}

export interface AllowedIncidentActions {
  canAssign: boolean;
  canDiagnose: boolean;
  canCorrective: boolean;
  canUploadEvidence: boolean;
  canConformity: boolean;
  canCancel: boolean;
}

/**
 * Matriz estricta de transiciones permitidas por `(estado, rol)` según `modelos-estado.md` §2.1.
 * Previene HTTP 422 ILLEGAL_STATE_TRANSITION en UI.
 */
export function getAllowedIncidentActions(
  estado: IncidentStatus,
  rol: SupportRole
): AllowedIncidentActions {
  const isTerminal = estado === 'CERRADA' || estado === 'CANCELADA';
  return {
    canAssign: estado === 'REGISTRADA' && (rol === 'ADMIN' || rol === 'RESPONSABLE_LAB'),
    canDiagnose:
      (estado === 'ASIGNADA' || estado === 'EN_DIAGNOSTICO') &&
      (rol === 'TECNICO' || rol === 'ADMIN'),
    canCorrective: estado === 'EN_ATENCION' && (rol === 'TECNICO' || rol === 'ADMIN'),
    canUploadEvidence:
      !isTerminal && (rol === 'ADMIN' || rol === 'RESPONSABLE_LAB' || rol === 'TECNICO'),
    canConformity: estado === 'RESUELTA' && rol === 'RESPONSABLE_LAB',
    canCancel:
      (estado === 'REGISTRADA' ||
        estado === 'ASIGNADA' ||
        estado === 'EN_DIAGNOSTICO' ||
        estado === 'EN_ATENCION') &&
      (rol === 'ADMIN' || rol === 'RESPONSABLE_LAB')
  };
}


/* ------------------------------ Mapeo API → DTO de pantalla ------------------------------ */

/** Detalle que devuelve `GET /incidencias/:id`: el DTO más las filas de BD (snake_case). */
type IncidentDetailApiDto = IncidentSummaryDto & {
  diagnosticos?: Array<Record<string, unknown>>;
  mantenimientosCorrectivos?: Array<Record<string, unknown>>;
};

const OPEN_STATES: IncidentStatus[] = ['REGISTRADA', 'ASIGNADA', 'EN_DIAGNOSTICO', 'EN_ATENCION', 'RESUELTA'];

/**
 * `IncidentSummaryDto` no trae activo, laboratorio, nombres, motivo de cancelación ni
 * `actualizadoEn`. Se completan con `GET /activos/{id}` y `GET /laboratorios` (best-effort);
 * los nombres solo se conocen si coinciden con la sesión. Quedan vacíos (`''`/`undefined`/`null`):
 * `codigoPatrimonial`, `activoDenominacion`, `activoCondicionTecnica` si el activo no se pudo
 * leer; `laboratorioCodigo`/`laboratorioNombre` si el laboratorio no está en el ámbito;
 * `reportadoPorNombre` y `tecnicoAsignadoNombre` de otros usuarios; `motivoCancelacion`,
 * `observacionReapertura` y `actualizadoEn` siempre.
 */
function toTicket(
  dto: IncidentSummaryDto,
  labs: Map<string, LabRef>,
  assets: Map<string, AssetRef>
): TicketIncidenciaDTO {
  const asset = assets.get(dto.activoId);
  const lab = labs.get(dto.laboratorioId);
  const tecnicoId = dto.tecnicoAsignadoId ?? undefined;
  return {
    id: dto.id,
    codigoTicket: dto.codigoTicket,
    activoId: dto.activoId,
    codigoPatrimonial: asset?.codigoPatrimonial ?? '',
    activoDenominacion: asset?.denominacion ?? '',
    activoCondicionTecnica: asset?.condicionTecnica ?? null,
    laboratorioId: dto.laboratorioId,
    laboratorioCodigo: lab?.codigoSala ?? '',
    laboratorioNombre: lab?.nombre ?? '',
    reportadoPorId: dto.reportadoPorId ?? 'ANONIMO',
    reportadoPorNombre: dto.reportadoPorId
      ? resolveUserName(dto.reportadoPorId)
      : (dto.informanteExterno ?? 'Anónimo (QR público)'),
    tecnicoAsignadoId: tecnicoId,
    tecnicoAsignadoNombre: tecnicoId ? resolveUserName(tecnicoId) : undefined,
    tituloFalla: dto.tituloFalla,
    descripcion: dto.descripcion,
    categoriaFalla: dto.categoriaFalla as IncidentCategory,
    prioridad: dto.prioridad as IncidentPriority,
    severidadReportada: dto.severidadReportada as IncidentPriority,
    afectaPracticaEnCurso: dto.afectaPracticaEnCurso,
    estado: dto.estado as IncidentStatus,
    fechaCreacion: dto.fechaCreacion,
    fechaResolucion: dto.fechaResolucion ?? undefined,
    fechaCierre: dto.fechaCierre ?? undefined,
    actualizadoEn: '',
    version: dto.version
  };
}

async function enrichTickets(dtos: IncidentSummaryDto[], signal?: AbortSignal): Promise<TicketIncidenciaDTO[]> {
  if (dtos.length === 0) return [];
  const [labs, assets] = await Promise.all([
    fetchLabIndex(signal),
    fetchAssetIndex(
      dtos.map((d) => d.activoId),
      signal
    )
  ]);
  return dtos.map((d) => toTicket(d, labs, assets));
}

function toDiagnostico(row: Record<string, unknown>, incidenciaId: string): DiagnosticoIncidenciaDTO {
  const tecnicoId = readString(row, 'tecnicoId', 'tecnico_id');
  const requiere = Boolean(row.requiereRepuestos ?? row.requiere_repuestos);
  return {
    id: readString(row, 'id'),
    incidenciaId: readString(row, 'incidenciaId', 'incidencia_id') || incidenciaId,
    tecnicoId,
    tecnicoNombre: resolveUserName(tecnicoId),
    causaRaiz: readString(row, 'causaRaiz', 'causa_raiz'),
    accionPropuesta: readString(row, 'accionPropuesta', 'accion_propuesta'),
    tiempoEstimadoMinutos: readNumber(row, 'tiempoEstimadoMinutos', 'tiempo_estimado_minutos'),
    requiereRepuestos: requiere,
    detalleRepuestos: readOptionalString(row, 'detalleRepuestos', 'detalle_repuestos'),
    registradoEn: readString(row, 'registradoEn', 'registrado_en')
  };
}

function toCorrectivo(row: Record<string, unknown>, incidenciaId: string): MantenimientoCorrectivoDTO {
  const tecnicoId = readString(row, 'tecnicoId', 'tecnico_id');
  return {
    id: readString(row, 'id'),
    incidenciaId: readString(row, 'incidenciaId', 'incidencia_id') || incidenciaId,
    activoId: readString(row, 'activoId', 'activo_id'),
    tecnicoId,
    tecnicoNombre: resolveUserName(tecnicoId),
    accionesRealizadas: readString(row, 'accionesRealizadas', 'acciones_realizadas'),
    resultado: readString(row, 'resultado') === 'EXITOSO' ? 'EXITOSO' : 'FALLIDO',
    observaciones: readOptionalString(row, 'observaciones'),
    duracionMinutos: readNumber(row, 'duracionMinutos', 'duracion_minutos'),
    ejecutadoEn: readString(row, 'ejecutadoEn', 'ejecutado_en')
  };
}

/**
 * No hay endpoint de eventos: la línea de tiempo se reconstruye solo con registros reales que
 * tienen fecha (creación, diagnósticos, correctivos, resolución y cierre). La cancelación y las
 * asignaciones no tienen fecha en la API y no aparecen. `actorRol` queda vacío.
 */
function buildTimeline(
  ticket: TicketIncidenciaDTO,
  diagnosticos: DiagnosticoIncidenciaDTO[],
  correctivos: MantenimientoCorrectivoDTO[]
): TimelineEventoDTO[] {
  const events: TimelineEventoDTO[] = [
    {
      id: `tl-${ticket.id}-creacion`,
      tipo: 'CREACION',
      titulo: 'Incidencia registrada (REGISTRADA)',
      detalle: `Prioridad ${ticket.prioridad} · Categoría ${ticket.categoriaFalla}.`,
      actorNombre: ticket.reportadoPorNombre,
      actorRol: '',
      estadoResultante: 'REGISTRADA',
      fecha: ticket.fechaCreacion
    }
  ];
  for (const d of diagnosticos) {
    events.push({
      id: `tl-diag-${d.id}`,
      tipo: 'DIAGNOSTICO',
      titulo: 'Diagnóstico asentado',
      detalle: `Causa raíz: ${d.causaRaiz}`,
      actorNombre: d.tecnicoNombre,
      actorRol: '',
      estadoResultante: 'EN_ATENCION',
      fecha: d.registradoEn
    });
  }
  for (const c of correctivos) {
    events.push({
      id: `tl-corr-${c.id}`,
      tipo: 'CORRECTIVO',
      titulo: `Mantenimiento correctivo ${c.resultado}`,
      detalle: `${c.accionesRealizadas} · Duración: ${c.duracionMinutos} min.`,
      actorNombre: c.tecnicoNombre,
      actorRol: '',
      estadoResultante: c.resultado === 'EXITOSO' ? 'RESUELTA' : 'EN_ATENCION',
      fecha: c.ejecutadoEn
    });
  }
  if (ticket.fechaCierre) {
    events.push({
      id: `tl-${ticket.id}-cierre`,
      tipo: 'CONFORMIDAD',
      titulo: 'Incidencia cerrada (CERRADA)',
      detalle: '',
      actorNombre: '',
      actorRol: '',
      estadoResultante: 'CERRADA',
      fecha: ticket.fechaCierre
    });
  }
  return events.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

async function countIncidents(
  filters: { estado: IncidentStatus; prioridad?: IncidentPriority },
  signal?: AbortSignal
): Promise<number> {
  const res = await apiFetch<PaginatedResult<IncidentSummaryDto>>(
    `/incidencias${toQuery({ estado: filters.estado, prioridad: filters.prioridad, page: 1, pageSize: 1 })}`,
    { signal }
  );
  return res.data?.total ?? 0;
}

/**
 * KPIs reales por conteo (`total` de `GET /incidencias` con `pageSize=1`), en el ámbito
 * de la sesión. La API no tiene endpoint de KPIs: son 10 consultas ligeras.
 */
async function fetchKpis(signal?: AbortSignal): Promise<IncidentKpiSummaryDTO> {
  const [registradas, asignadas, enDiagnostico, enAtencion, resueltas, ...criticas] = await Promise.all([
    countIncidents({ estado: 'REGISTRADA' }, signal),
    countIncidents({ estado: 'ASIGNADA' }, signal),
    countIncidents({ estado: 'EN_DIAGNOSTICO' }, signal),
    countIncidents({ estado: 'EN_ATENCION' }, signal),
    countIncidents({ estado: 'RESUELTA' }, signal),
    ...OPEN_STATES.map((estado) => countIncidents({ estado, prioridad: 'CRITICA' }, signal))
  ]);
  return {
    registradas,
    enAtencion: asignadas + enDiagnostico + enAtencion,
    criticas: criticas.reduce((acc, n) => acc + n, 0),
    resueltasPorCerrar: resueltas
  };
}

export const supportIncidentsAdapter = {
  /**
   * `GET /incidencias` (laboratorioId, estado, prioridad, page, pageSize) + KPIs por conteo.
   * `q` y `categoria` no los soporta la API: filtran solo la página recibida y `total`
   * sigue siendo el de la API.
   */
  async listar(
    params: ListIncidentsParams,
    signal?: AbortSignal
  ): Promise<{
    items: TicketIncidenciaDTO[];
    total: number;
    kpis: IncidentKpiSummaryDTO;
  }> {
    return supportCall(async () => {
      const [page, kpis] = await Promise.all([
        apiFetch<PaginatedResult<IncidentSummaryDto>>(
          `/incidencias${toQuery({
            laboratorioId: params.laboratorioId,
            estado: params.estado,
            prioridad: params.prioridad,
            page: Math.max(1, params.page),
            pageSize: params.pageSize
          })}`,
          { signal }
        ),
        fetchKpis(signal)
      ]);
      const q = (params.q ?? '').trim().toLowerCase();
      const raw = (page.data?.items ?? []).filter((t) => {
        if (params.categoria && t.categoriaFalla !== params.categoria) return false;
        if (q) {
          const hay = `${t.codigoTicket} ${t.tituloFalla} ${t.descripcion}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const items = await enrichTickets(raw, signal);
      return { items, total: page.data?.total ?? 0, kpis };
    });
  },

  /**
   * `POST /incidencias` con `Idempotency-Key`. La API deriva el laboratorio del activo, por eso
   * `laboratorioId` no se envía (la validación rechaza campos no declarados).
   */
  async registrar(
    payload: CreateIncidentPayload,
    actor: { id: string; nombre: string; rol: SupportRole }
  ): Promise<TicketIncidenciaDTO> {
    return supportCall(async () => {
      const res = await apiFetch<IncidentSummaryDto>('/incidencias', {
        method: 'POST',
        idempotencyKey: payload.idempotencyKey ?? createIdempotencyKey(),
        body: JSON.stringify({
          activoId: payload.activoId,
          tituloFalla: payload.tituloFalla.trim(),
          descripcion: payload.descripcion.trim(),
          categoriaFalla: payload.categoriaFalla,
          severidadReportada: payload.severidadReportada,
          afectaPracticaEnCurso: payload.afectaPracticaEnCurso
        })
      });
      const [ticket] = await enrichTickets([res.data]);
      return {
        ...ticket,
        reportadoPorNombre: ticket.reportadoPorId === actor.id ? actor.nombre : ticket.reportadoPorNombre
      };
    });
  },

  /** `PATCH /incidencias/:id/estado` `{ estado: 'CANCELADA', motivoCancelacion }` + `If-Match`. */
  async cancelar(
    id: string,
    payload: CancelIncidentPayload,
    _actor: { nombre: string; rol: SupportRole }
  ): Promise<TicketIncidenciaDTO> {
    return supportCall(async () => {
      const res = await apiFetch<IncidentSummaryDto>(`/incidencias/${encodeURIComponent(id)}/estado`, {
        method: 'PATCH',
        ifMatch: payload.version,
        body: JSON.stringify({ estado: 'CANCELADA', motivoCancelacion: payload.motivoCancelacion.trim() })
      });
      const [ticket] = await enrichTickets([res.data]);
      return { ...ticket, motivoCancelacion: payload.motivoCancelacion.trim() };
    });
  },

  /**
   * `GET /incidencias/:id` (versión desde el cuerpo o el `ETag`). `evidencias` queda `[]`
   * (RF-020, R2). La línea de tiempo se reconstruye con registros reales (ver `buildTimeline`).
   */
  async obtenerDetalle(id: string, signal?: AbortSignal): Promise<TicketDetalle360DTO> {
    return supportCall(async () => {
      const res = await apiFetchWithMeta<IncidentDetailApiDto>(`/incidencias/${encodeURIComponent(id)}`, {
        signal
      });
      const data = res.data;
      const etagVersion = Number((res.etag ?? '').replace(/^W\//, '').replace(/"/g, ''));
      const version =
        typeof data.version === 'number' ? data.version : Number.isFinite(etagVersion) ? etagVersion : 0;
      const [ticket] = await enrichTickets([{ ...data, version }], signal);
      const diagnosticos = (data.diagnosticos ?? []).map((r) => toDiagnostico(r, id));
      const correctivos = (data.mantenimientosCorrectivos ?? []).map((r) => toCorrectivo(r, id));
      return {
        ticket,
        diagnosticos,
        correctivos,
        evidencias: [],
        timeline: buildTimeline(ticket, diagnosticos, correctivos)
      };
    });
  },

  /** `PATCH /incidencias/:id/asignacion` `{ tecnicoId }` + `If-Match`; luego relee el detalle. */
  async asignarTecnico(
    id: string,
    payload: AssignTechnicianPayload,
    _actor: { nombre: string; rol: SupportRole }
  ): Promise<TicketDetalle360DTO> {
    await supportCall(() =>
      apiFetch<IncidentSummaryDto>(`/incidencias/${encodeURIComponent(id)}/asignacion`, {
        method: 'PATCH',
        ifMatch: payload.version,
        body: JSON.stringify({ tecnicoId: payload.tecnicoId })
      })
    );
    return supportIncidentsAdapter.obtenerDetalle(id);
  },

  /**
   * `PATCH /incidencias/:id/diagnostico` + `If-Match`; luego relee el detalle.
   * Nota: la API deja la incidencia en `EN_ATENCION` aunque `requiereRepuestos` sea `true`.
   */
  async registrarDiagnostico(
    id: string,
    payload: RecordDiagnosticPayload,
    _actor: { id: string; nombre: string; rol: SupportRole }
  ): Promise<TicketDetalle360DTO> {
    await supportCall(() =>
      apiFetch<IncidentSummaryDto>(`/incidencias/${encodeURIComponent(id)}/diagnostico`, {
        method: 'PATCH',
        ifMatch: payload.version,
        body: JSON.stringify({
          causaRaiz: payload.causaRaiz.trim(),
          accionPropuesta: payload.accionPropuesta.trim(),
          tiempoEstimadoMinutos: payload.tiempoEstimadoMinutos,
          requiereRepuestos: payload.requiereRepuestos,
          ...(payload.requiereRepuestos && payload.detalleRepuestos?.trim()
            ? { detalleRepuestos: payload.detalleRepuestos.trim() }
            : {})
        })
      })
    );
    return supportIncidentsAdapter.obtenerDetalle(id);
  },

  /**
   * `POST /mantenimientos` (CorrectiveMaintenanceBodyDto) con `Idempotency-Key`; luego relee
   * el detalle. El endpoint no usa `If-Match`: `payload.version` no se envía.
   */
  async registrarCorrectivo(
    id: string,
    payload: RecordCorrectivePayload,
    _actor: { id: string; nombre: string; rol: SupportRole }
  ): Promise<TicketDetalle360DTO> {
    await supportCall(() =>
      apiFetch<Record<string, unknown>>('/mantenimientos', {
        method: 'POST',
        idempotencyKey: createIdempotencyKey(),
        body: JSON.stringify({
          incidenciaId: id,
          accionesRealizadas: payload.accionesRealizadas.trim(),
          resultado: payload.resultado,
          duracionMinutos: payload.duracionMinutos,
          ...(payload.observaciones?.trim() ? { observaciones: payload.observaciones.trim() } : {})
        })
      })
    );
    return supportIncidentsAdapter.obtenerDetalle(id);
  },

  /**
   * `POST /evidencias` (PresignUploadBodyDto, RF-020) y luego relee el detalle.
   */
  async subirEvidencia(
    id: string,
    file: { name: string; type: string; size: number; urlPreview: string; descripcion?: string },
    _actor: { nombre: string; rol: SupportRole }
  ): Promise<TicketDetalle360DTO> {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    await supportCall(() =>
      apiFetch<Record<string, unknown>>('/evidencias', {
        method: 'POST',
        body: JSON.stringify({
          categoria: 'EVIDENCIA_INCIDENCIA',
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: Math.max(1, Math.round(file.size || 1)),
          ...(isUuid ? { entidadId: id } : {})
        })
      })
    );
    return supportIncidentsAdapter.obtenerDetalle(id);
  },

  /**
   * `PATCH /incidencias/:id/conformidad` (RF-045) y luego relee el detalle.
   */
  async registrarConformidad(
    id: string,
    payload: ConformityDecisionPayload,
    _actor: { nombre: string; rol: SupportRole }
  ): Promise<TicketDetalle360DTO> {
    await supportCall(() =>
      apiFetch<Record<string, unknown>>(`/incidencias/${encodeURIComponent(id)}/conformidad`, {
        method: 'PATCH',
        body: JSON.stringify({
          conforme: payload.decision === 'APROBAR_CIERRE',
          ...(payload.observacionReapertura?.trim()
            ? { observacion: payload.observacionReapertura.trim() }
            : {})
        })
      })
    );
    return supportIncidentsAdapter.obtenerDetalle(id);
  }
};
