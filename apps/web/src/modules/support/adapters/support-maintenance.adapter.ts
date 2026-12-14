/**
 * Adaptador DTO tipado para:
 *   - SCR-019 (`/mantenimientos`, R20): RF-026, RF-050 (MVP); RF-027 y RF-028 (R2)
 *   - SCR-022 (`/metrologia`, R23): RF-061, RF-075 (R2) → diferido
 *   - SCR-023 (`/almacen-repuestos`, R24): RF-068 (R2) → diferido
 *   - SCR-024 (`/base-conocimientos`, R25): RF-073 (R2) → diferido
 *
 * Endpoints reales (`apps/api/src/modules/support/presentation/mantenimientos.controller.ts`):
 *   - GET  /api/v1/mantenimientos/preventivos
 *   - POST /api/v1/mantenimientos/programacion
 *   - POST /api/v1/mantenimientos/preventivos/:id/iniciar   (If-Match)
 *   - POST /api/v1/mantenimientos/preventivos/:id/ejecutar  (If-Match)
 */

import type { PreventiveOrderDto } from '@sgl-unsch/contracts';
import { apiFetch, toQuery } from '@/shared/api/client';
import {
  type AssetRef,
  type CondicionTecnicaActivo,
  type LabRef,
  type SupportRole,
  SupportAdapterError,
  deferredSupportError,
  fetchAssetIndex,
  fetchLabIndex,
  readField,
  readNumber,
  readOptionalString,
  readString,
  resolveUserName,
  supportCall
} from './support-core';

/* ============================== SCR-019: Mantenimiento Preventivo ============================== */

export type PreventiveOrderStatus = 'PROGRAMADO' | 'EN_EJECUCION' | 'COMPLETADO' | 'CANCELADO';

export interface ChecklistItemDTO {
  id: string;
  etiqueta: string;
  completado: boolean;
}

export interface OrdenPreventivoDTO {
  id: string;
  codigoOrden: string;
  activoId: string;
  codigoPatrimonial: string;
  activoDenominacion: string;
  /** Condición real leída de `GET /activos/{id}`; `null` si no se pudo resolver. */
  activoCondicionTecnica: CondicionTecnicaActivo | null;
  laboratorioId: string;
  laboratorioCodigo: string;
  laboratorioNombre: string;
  tecnicoAsignadoId: string;
  tecnicoAsignadoNombre: string;
  fechaProgramada: string; // YYYY-MM-DD
  proximoMantenimientoSugerido?: string;
  checklistPlantilla: ChecklistItemDTO[];
  checklistEjecutado?: ChecklistItemDTO[];
  estado: PreventiveOrderStatus;
  resultado?: 'EXITOSO' | 'FALLIDO';
  observaciones?: string;
  iniciadoEn?: string;
  completadoEn?: string;
  version: number;
}

export interface AlertaPreventivoDTO {
  id: string;
  ordenId: string;
  codigoOrden: string;
  activoDenominacion: string;
  codigoPatrimonial: string;
  laboratorioCodigo: string;
  fechaProgramada: string;
  diasRestantes: number;
  nivel: 'VENCIDA' | 'PROXIMA';
}

export interface ProgramarOrdenPayload {
  laboratorioId: string;
  activoId: string;
  tecnicoAsignadoId: string;
  fechaProgramada: string;
  checklistItems: string[];
}

export interface EjecutarChecklistPayload {
  checklistEjecutado: ChecklistItemDTO[];
  resultado: 'EXITOSO' | 'FALLIDO';
  observaciones?: string;
  version: number;
}

export const CHECKLIST_TEMPLATES: Record<string, string[]> = {
  COMPUTO: [
    'Limpieza interna de polvo y ventiladores',
    'Verificación de pasta térmica y temperaturas CPU',
    'Comprobación de integridad S.M.A.R.T. de disco',
    'Actualización de parches del sistema operativo y BIOS'
  ],
  INSTRUMENTAL: [
    'Limpieza de cámara óptica / platillo de medición',
    'Verificación de nivelación y estabilidad de lectura',
    'Comprobación de fuente de alimentación y fusibles',
    'Prueba funcional con patrón de referencia'
  ],
  REDES_ENERGIA: [
    'Inspección de bornes, baterías y carga nominal',
    'Limpieza de filtros de aire y revisión de ventiladores',
    'Verificación de logs de error y temperatura',
    'Prueba de conmutación y respaldo eléctrico'
  ]
};

/* ============================== SCR-022: Metrología ISO/IEC 17025 ============================== */

export type VigenciaMetrologica = 'VIGENTE' | 'POR_VENCER' | 'VENCIDO';

export interface CertificadoMetrologicoDTO {
  id: string;
  numeroCertificado: string;
  entidadCalibradora: string;
  fechaEmision: string;
  archivoNombre: string;
  archivoUrl: string;
}

export interface InstrumentoMetrologiaDTO {
  id: string;
  activoId: string;
  codigoPatrimonial: string;
  denominacion: string;
  marcaModelo: string;
  laboratorioId: string;
  laboratorioCodigo: string;
  laboratorioNombre: string;
  ultimaCalibracion: string;
  proximaCalibracion: string;
  incertidumbreExpandida: string;
  vigencia: VigenciaMetrologica;
  ultimoCertificado?: CertificadoMetrologicoDTO;
  version: number;
}

export interface RegistrarCalibracionPayload {
  instrumentoId: string;
  fechaCalibracion: string;
  fechaProximaCalibracion: string;
  incertidumbreExpandida: string;
  observaciones?: string;
}

export interface RegistrarCertificadoPayload {
  instrumentoId: string;
  numeroCertificado: string;
  laboratorioCalibrador: string;
  fechaEmision: string;
  archivoNombre: string;
}

/* ============================== SCR-023: Almacén de Repuestos ============================== */

export type RepuestoCategoria = 'RAM' | 'DISCO' | 'FUENTE' | 'PLACA' | 'CABLE' | 'OTRO';
export type StockNivel = 'NORMAL' | 'CRITICO' | 'AGOTADO';

export interface RepuestoDTO {
  id: string;
  codigoParte: string;
  descripcion: string;
  categoria: RepuestoCategoria;
  ubicacionEstante: string;
  stockDisponible: number;
  stockMinimo: number;
  unidadMedida: string;
  ultimoMovimientoEn: string;
  version: number;
}

export interface DespachoRepuestoPayload {
  repuestoId: string;
  incidenciaId: string;
  cantidad: number;
  observacion?: string;
  version: number;
}

export interface EntradaStockPayload {
  codigoParte: string;
  descripcion: string;
  categoria: RepuestoCategoria;
  ubicacionEstante: string;
  cantidad: number;
  stockMinimo: number;
}

/**
 * La tabla `repuestos_almacen` no guarda categoría (columnas: codigo, nombre, stock_actual,
 * stock_minimo, unidad). Para que el filtro por categoría sirva, se deduce del código o el nombre
 * del repuesto; lo que no encaje queda en OTRO.
 */
export function inferRepuestoCategoria(codigo: string, nombre: string): RepuestoCategoria {
  const texto = `${codigo} ${nombre}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  if (/\b(RAM|DDR\d?|SODIMM|DIMM|MEMORIA)\b/.test(texto)) return 'RAM';
  if (/\b(DISCO|SSD|HDD|NVME|M\.2|ALMACENAMIENTO)\b/.test(texto)) return 'DISCO';
  if (/\b(FUENTE|PSU|ADAPTADOR DE CORRIENTE|CARGADOR)\b/.test(texto)) return 'FUENTE';
  if (/\b(PLACA|MAINBOARD|MOTHERBOARD|TARJETA MADRE)\b/.test(texto)) return 'PLACA';
  if (/\b(CABLE|HDMI|VGA|PATCH|UTP|USB-C|DISPLAYPORT)\b/.test(texto)) return 'CABLE';
  return 'OTRO';
}

export function getStockNivel(stockDisponible: number, stockMinimo: number): StockNivel {
  if (stockDisponible <= 0) return 'AGOTADO';
  if (stockDisponible <= stockMinimo) return 'CRITICO';
  return 'NORMAL';
}

/* ============================== SCR-024: Base de Conocimientos ============================== */

export type KnowledgeCategory = 'HARDWARE' | 'REDES' | 'INSTRUMENTAL' | 'SOFTWARE' | 'SST';

export interface ArticuloConocimientoDTO {
  id: string;
  titulo: string;
  resumen: string;
  categoria: KnowledgeCategory;
  equipoRelacionado: string;
  tags: string[];
  contenidoMarkdown: string;
  autorNombre: string;
  actualizadoEn: string;
  vistas: number;
  votosUtiles: number;
}

export interface CrearArticuloPayload {
  titulo: string;
  categoria: KnowledgeCategory;
  equipoRelacionado: string;
  tags: string[];
  contenidoMarkdown: string;
}

/* ============================== Mapeo API → DTO de pantalla ============================== */

/** Normaliza un checklist JSON de la API (objetos `{id, etiqueta, completado}` o textos). */
function toChecklist(value: unknown, prefix: string): ChecklistItemDTO[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.map((item, idx) => {
    if (typeof item === 'string') return { id: `${prefix}-${idx}`, etiqueta: item, completado: false };
    return {
      id: readString(item, 'id') || `${prefix}-${idx}`,
      etiqueta: readString(item, 'etiqueta', 'nombre', 'item'),
      completado: Boolean(readField(item, 'completado'))
    };
  });
}

/**
 * Acepta tanto `PreventiveOrderDto` (camelCase, listado y programación) como la fila de BD
 * (snake_case) que devuelven `iniciar` y `ejecutar`.
 *
 * Campos que la API no expone y quedan vacíos: `codigoOrden` (`''`),
 * `tecnicoAsignadoNombre` (`''` salvo que sea el usuario de la sesión),
 * `proximoMantenimientoSugerido` (RF-027, R2), `checklistPlantilla` en el listado (`[]`:
 * `PreventiveOrderDto` no la incluye), y los datos del activo/laboratorio si no se pudieron leer.
 */
function toOrden(
  row: PreventiveOrderDto | Record<string, unknown>,
  labs: Map<string, LabRef>,
  assets: Map<string, AssetRef>,
  fallbackChecklist?: ChecklistItemDTO[]
): OrdenPreventivoDTO {
  const id = readString(row, 'id');
  const activoId = readString(row, 'activoId', 'activo_id');
  const laboratorioId = readString(row, 'laboratorioId', 'laboratorio_id');
  const tecnicoAsignadoId = readString(row, 'tecnicoAsignadoId', 'tecnico_asignado_id');
  const asset = assets.get(activoId);
  const lab = labs.get(laboratorioId);
  const resultado = readOptionalString(row, 'resultado');
  return {
    id,
    codigoOrden: '',
    activoId,
    codigoPatrimonial: asset?.codigoPatrimonial ?? '',
    activoDenominacion: asset?.denominacion ?? '',
    activoCondicionTecnica: asset?.condicionTecnica ?? null,
    laboratorioId,
    laboratorioCodigo: lab?.codigoSala ?? '',
    laboratorioNombre: lab?.nombre ?? '',
    tecnicoAsignadoId,
    tecnicoAsignadoNombre: resolveUserName(tecnicoAsignadoId),
    fechaProgramada: readString(row, 'fechaProgramada', 'fecha_programada').slice(0, 10),
    proximoMantenimientoSugerido: undefined,
    checklistPlantilla:
      toChecklist(readField(row, 'checklistPlantilla', 'checklist_plantilla'), `${id}-p`) ?? fallbackChecklist ?? [],
    checklistEjecutado: toChecklist(readField(row, 'checklistEjecutado', 'checklist_ejecutado'), `${id}-e`),
    estado: readString(row, 'estado') as PreventiveOrderStatus,
    resultado: resultado === 'EXITOSO' || resultado === 'FALLIDO' ? resultado : undefined,
    observaciones: readOptionalString(row, 'observaciones'),
    iniciadoEn: readOptionalString(row, 'iniciadoEn', 'iniciado_en'),
    completadoEn: readOptionalString(row, 'completadoEn', 'completado_en'),
    version: readNumber(row, 'version')
  };
}

async function enrichOrdenes(
  rows: Array<PreventiveOrderDto | Record<string, unknown>>,
  signal?: AbortSignal,
  fallbackChecklist?: ChecklistItemDTO[]
): Promise<OrdenPreventivoDTO[]> {
  if (rows.length === 0) return [];
  const [labs, assets] = await Promise.all([
    fetchLabIndex(signal),
    fetchAssetIndex(
      rows.map((r) => readString(r, 'activoId', 'activo_id')),
      signal
    )
  ]);
  return rows.map((r) => toOrden(r, labs, assets, fallbackChecklist));
}

async function listarOrdenesApi(laboratorioId?: string | null, signal?: AbortSignal): Promise<PreventiveOrderDto[]> {
  const res = await apiFetch<PreventiveOrderDto[]>(
    `/mantenimientos/preventivos${toQuery({ laboratorioId })}`,
    { signal }
  );
  return res.data ?? [];
}

/* ============================== Export del adaptador ============================== */

export const supportMaintenanceAdapter = {
  /* --- SCR-019 Preventivos --- */

  /**
   * `GET /mantenimientos/preventivos?laboratorioId=…`. `estado` y `tecnicoId` no los filtra la
   * API: se aplican sobre la respuesta. `alertas` queda `[]` (RF-028, Release 2).
   */
  async listarPreventivos(
    filters: { laboratorioId?: string | null; estado?: PreventiveOrderStatus | null; tecnicoId?: string | null },
    signal?: AbortSignal
  ): Promise<{ ordenes: OrdenPreventivoDTO[]; alertas: AlertaPreventivoDTO[] }> {
    return supportCall(async () => {
      const [allRows, alertsRes] = await Promise.all([
        listarOrdenesApi(filters.laboratorioId, signal),
        apiFetch<{ preventivosVencidos?: Array<Record<string, unknown>> }>('/mantenimientos/alertas', { signal }).catch(
          () => null
        )
      ]);
      const rows = allRows.filter((o) => {
        if (filters.estado && o.estado !== filters.estado) return false;
        if (filters.tecnicoId && o.tecnicoAsignadoId !== filters.tecnicoId) return false;
        return true;
      });
      const ordenes = await enrichOrdenes(rows, signal);
      const rawAlerts = Array.isArray(alertsRes?.data?.preventivosVencidos)
        ? alertsRes!.data.preventivosVencidos
        : [];
      const now = Date.now();
      const alertas: AlertaPreventivoDTO[] = rawAlerts.map((a) => {
        const fecha = readString(a, 'fechaProgramada', 'fecha_programada').slice(0, 10);
        const dias = Math.round((new Date(fecha || now).getTime() - now) / 86_400_000);
        return {
          id: readString(a, 'id'),
          ordenId: readString(a, 'id'),
          codigoOrden: readString(a, 'codigoOrden', 'codigo_orden'),
          activoDenominacion: readString(a, 'activoId', 'activo_id'),
          codigoPatrimonial: '',
          laboratorioCodigo: readString(a, 'laboratorioId', 'laboratorio_id'),
          fechaProgramada: fecha,
          diasRestantes: Number.isFinite(dias) ? dias : 0,
          nivel: dias < 0 ? 'VENCIDA' : 'PROXIMA'
        };
      });
      return { ordenes, alertas };
    });
  },

  /**
   * `POST /mantenimientos/programacion` (SchedulePreventiveBodyDto). La respuesta no incluye la
   * plantilla del checklist: se devuelve la que se acaba de enviar.
   */
  async programarOrden(payload: ProgramarOrdenPayload, _rol: SupportRole): Promise<OrdenPreventivoDTO> {
    const checklist: ChecklistItemDTO[] = payload.checklistItems.map((etiqueta, idx) => ({
      id: `chk-${idx + 1}`,
      etiqueta,
      completado: false
    }));
    return supportCall(async () => {
      const res = await apiFetch<PreventiveOrderDto>('/mantenimientos/programacion', {
        method: 'POST',
        body: JSON.stringify({
          activoId: payload.activoId,
          laboratorioId: payload.laboratorioId,
          tecnicoAsignadoId: payload.tecnicoAsignadoId || null,
          fechaProgramada: payload.fechaProgramada,
          checklistPlantilla: checklist
        })
      });
      const [orden] = await enrichOrdenes([res.data], undefined, checklist);
      return orden;
    });
  },

  /**
   * `POST /mantenimientos/preventivos/:id/iniciar` + `If-Match`. La firma no recibe la versión:
   * si no se pasa `version`, se lee de `GET /mantenimientos/preventivos`.
   */
  async iniciarOrdenPreventiva(id: string, _rol: SupportRole, version?: number): Promise<OrdenPreventivoDTO> {
    return supportCall(async () => {
      let ifMatch = version;
      if (ifMatch === undefined) {
        const current = (await listarOrdenesApi()).find((o) => o.id === id);
        if (!current) {
          throw new SupportAdapterError({ status: 404, code: 'NOT_FOUND', message: 'Orden preventiva no encontrada.' });
        }
        ifMatch = current.version;
      }
      const res = await apiFetch<Record<string, unknown>>(
        `/mantenimientos/preventivos/${encodeURIComponent(id)}/iniciar`,
        { method: 'POST', ifMatch }
      );
      const [orden] = await enrichOrdenes([res.data]);
      return orden;
    });
  },

  /** `POST /mantenimientos/preventivos/:id/ejecutar` (ExecutePreventiveBodyDto) + `If-Match`. */
  async ejecutarOrdenPreventiva(
    id: string,
    payload: EjecutarChecklistPayload,
    _rol: SupportRole
  ): Promise<OrdenPreventivoDTO> {
    return supportCall(async () => {
      const res = await apiFetch<Record<string, unknown>>(
        `/mantenimientos/preventivos/${encodeURIComponent(id)}/ejecutar`,
        {
          method: 'POST',
          ifMatch: payload.version,
          body: JSON.stringify({
            resultado: payload.resultado,
            checklistEjecutado: payload.checklistEjecutado,
            ...(payload.observaciones?.trim() ? { observaciones: payload.observaciones.trim() } : {})
          })
        }
      );
      const [orden] = await enrichOrdenes([res.data]);
      return orden;
    });
  },

  /* --- SCR-022 Metrología (R23, Release 2) --- */
  async listarInstrumentosMetrologia(
    filters: { q?: string; laboratorioId?: string | null; vigencia?: VigenciaMetrologica | null },
    signal?: AbortSignal
  ): Promise<InstrumentoMetrologiaDTO[]> {
    return supportCall(async () => {
      const res = await apiFetch<Array<Record<string, unknown>>>('/metrologia/calibraciones', { signal });
      const rows = Array.isArray(res.data) ? res.data : [];
      const [labs, assets] = await Promise.all([
        fetchLabIndex(signal),
        fetchAssetIndex(
          rows.map((r) => readString(r, 'activoId', 'activo_id')),
          signal
        )
      ]);
      const todayMs = Date.now();
      const q = (filters.q ?? '').trim().toLowerCase();
      return rows
        .map((r): InstrumentoMetrologiaDTO => {
          const activoId = readString(r, 'activoId', 'activo_id');
          const asset = assets.get(activoId);
          const labId = readString(r, 'laboratorioId', 'laboratorio_id');
          const lab = labs.get(labId);
          const ultima = readString(r, 'fechaCalibracion', 'fecha_calibracion').slice(0, 10);
          const proxima = readString(r, 'proximaCalibracion', 'proxima_calibracion').slice(0, 10);
          const diffDays = Math.round((new Date(proxima || todayMs).getTime() - todayMs) / 86_400_000);
          const vigencia: VigenciaMetrologica =
            diffDays < 0 ? 'VENCIDO' : diffDays <= 30 ? 'POR_VENCER' : 'VIGENTE';
          return {
            id: readString(r, 'id'),
            activoId,
            codigoPatrimonial: asset?.codigoPatrimonial ?? '',
            denominacion: asset?.denominacion ?? '',
            marcaModelo: readString(r, 'patronReferencia', 'patron_referencia'),
            laboratorioId: labId,
            laboratorioCodigo: lab?.codigoSala ?? '',
            laboratorioNombre: lab?.nombre ?? '',
            ultimaCalibracion: ultima,
            proximaCalibracion: proxima,
            incertidumbreExpandida: readString(r, 'incertidumbre'),
            vigencia,
            version: readNumber(r, 'version') || 1
          };
        })
        .filter((i) => (filters.laboratorioId ? i.laboratorioId === filters.laboratorioId : true))
        .filter((i) => (filters.vigencia ? i.vigencia === filters.vigencia : true))
        .filter((i) =>
          q ? `${i.codigoPatrimonial} ${i.denominacion} ${i.marcaModelo}`.toLowerCase().includes(q) : true
        );
    });
  },

  async registrarCalibracion(
    payload: RegistrarCalibracionPayload,
    _rol: SupportRole
  ): Promise<InstrumentoMetrologiaDTO> {
    return supportCall(async () => {
      const res = await apiFetch<Record<string, unknown>>(
        `/instrumentos/${encodeURIComponent(payload.instrumentoId)}/calibraciones`,
        {
          method: 'POST',
          body: JSON.stringify({
            laboratorioCalibrador: 'INACAL / Laboratorio acreditado',
            patronReferencia: payload.observaciones?.trim() || 'Patrón trazable ISO/IEC 17025',
            incertidumbre: payload.incertidumbreExpandida,
            fechaCalibracion: payload.fechaCalibracion,
            proximaCalibracion: payload.fechaProximaCalibracion,
            resultado: 'CONFORME'
          })
        }
      );
      const row = res.data ?? {};
      const activoId = readString(row, 'activoId', 'activo_id') || payload.instrumentoId;
      const assets = await fetchAssetIndex([activoId]);
      const asset = assets.get(activoId);
      const proxima = readString(row, 'proximaCalibracion', 'proxima_calibracion').slice(0, 10) || payload.fechaProximaCalibracion;
      const diffDays = Math.round((new Date(proxima).getTime() - Date.now()) / 86_400_000);
      return {
        id: readString(row, 'id'),
        activoId,
        codigoPatrimonial: asset?.codigoPatrimonial ?? '',
        denominacion: asset?.denominacion ?? '',
        marcaModelo: readString(row, 'patronReferencia', 'patron_referencia'),
        laboratorioId: '',
        laboratorioCodigo: '',
        laboratorioNombre: '',
        ultimaCalibracion: readString(row, 'fechaCalibracion', 'fecha_calibracion').slice(0, 10) || payload.fechaCalibracion,
        proximaCalibracion: proxima,
        incertidumbreExpandida: readString(row, 'incertidumbre') || payload.incertidumbreExpandida,
        vigencia: diffDays < 0 ? 'VENCIDO' : diffDays <= 30 ? 'POR_VENCER' : 'VIGENTE',
        version: 1
      };
    });
  },

  async registrarCertificadoMetrologico(
    payload: RegistrarCertificadoPayload,
    _rol: SupportRole
  ): Promise<InstrumentoMetrologiaDTO> {
    return supportCall(async () => {
      const res = await apiFetch<Record<string, unknown>>('/metrologia/certificados', {
        method: 'POST',
        body: JSON.stringify({
          calibracionId: payload.instrumentoId,
          numeroCertificado: payload.numeroCertificado,
          normaAplicada: payload.laboratorioCalibrador || 'ISO/IEC 17025',
          archivoObjectKey: payload.archivoNombre,
          emitidoEn: payload.fechaEmision
        })
      });
      const cert = res.data ?? {};
      const list = await supportMaintenanceAdapter.listarInstrumentosMetrologia({});
      const found = list.find((i) => i.id === payload.instrumentoId || i.activoId === payload.instrumentoId);
      const base: InstrumentoMetrologiaDTO = found ?? {
        id: payload.instrumentoId,
        activoId: payload.instrumentoId,
        codigoPatrimonial: '',
        denominacion: '',
        marcaModelo: '',
        laboratorioId: '',
        laboratorioCodigo: '',
        laboratorioNombre: '',
        ultimaCalibracion: payload.fechaEmision,
        proximaCalibracion: payload.fechaEmision,
        incertidumbreExpandida: '',
        vigencia: 'VIGENTE',
        version: 1
      };
      return {
        ...base,
        ultimoCertificado: {
          id: readString(cert, 'id'),
          numeroCertificado: readString(cert, 'numeroCertificado', 'numero_certificado') || payload.numeroCertificado,
          entidadCalibradora: payload.laboratorioCalibrador,
          fechaEmision: readString(cert, 'emitidoEn', 'emitido_en').slice(0, 10) || payload.fechaEmision,
          archivoNombre: payload.archivoNombre,
          archivoUrl: readString(cert, 'archivoObjectKey', 'archivo_object_key') || payload.archivoNombre
        }
      };
    });
  },

  /* --- SCR-023 Almacén de Repuestos (R24, Release 2) --- */
  async listarRepuestos(
    filters: { q?: string; categoria?: RepuestoCategoria | null; nivelStock?: StockNivel | null },
    signal?: AbortSignal
  ): Promise<{ items: RepuestoDTO[]; criticosCount: number }> {
    return supportCall(async () => {
      const res = await apiFetch<Array<Record<string, unknown>>>('/mantenimiento/repuestos', { signal });
      const rows = Array.isArray(res.data) ? res.data : [];
      const q = (filters.q ?? '').trim().toLowerCase();
      const mapped: RepuestoDTO[] = rows.map((r) => {
        // Columnas reales de `repuestos_almacen`: codigo y unidad (se aceptan alias por compatibilidad).
        const codigoParte = readString(r, 'codigo', 'codigoRepuesto', 'codigo_repuesto');
        const descripcion = readString(r, 'nombre');
        return {
          id: readString(r, 'id'),
          codigoParte,
          descripcion,
          categoria: inferRepuestoCategoria(codigoParte, descripcion),
          ubicacionEstante: '',
          stockDisponible: readNumber(r, 'stockActual', 'stock_actual'),
          stockMinimo: readNumber(r, 'stockMinimo', 'stock_minimo'),
          unidadMedida: readString(r, 'unidad', 'unidadMedida', 'unidad_medida') || 'UND',
          ultimoMovimientoEn: readString(r, 'creadoEn', 'creado_en'),
          version: readNumber(r, 'version') || 1
        };
      });
      const filtered = mapped
        .filter((p) => (filters.categoria ? p.categoria === filters.categoria : true))
        .filter((p) => (filters.nivelStock ? getStockNivel(p.stockDisponible, p.stockMinimo) === filters.nivelStock : true))
        .filter((p) => (q ? `${p.codigoParte} ${p.descripcion}`.toLowerCase().includes(q) : true));
      const criticosCount = mapped.filter((p) => getStockNivel(p.stockDisponible, p.stockMinimo) !== 'NORMAL').length;
      return { items: filtered, criticosCount };
    });
  },

  async despacharRepuesto(payload: DespachoRepuestoPayload, _rol: SupportRole): Promise<RepuestoDTO> {
    return supportCall(async () => {
      await apiFetch<Record<string, unknown>>('/mantenimiento/repuestos/despacho', {
        method: 'POST',
        body: JSON.stringify({
          repuestoId: payload.repuestoId,
          ...(payload.incidenciaId ? { mantenimientoId: payload.incidenciaId } : {}),
          cantidad: payload.cantidad,
          ...(payload.observacion?.trim() ? { motivo: payload.observacion.trim() } : {})
        })
      });
      const list = await supportMaintenanceAdapter.listarRepuestos({});
      const updated = list.items.find((p) => p.id === payload.repuestoId);
      if (updated) return updated;
      return {
        id: payload.repuestoId,
        codigoParte: '',
        descripcion: '',
        categoria: 'OTRO',
        ubicacionEstante: '',
        stockDisponible: 0,
        stockMinimo: 0,
        unidadMedida: 'UND',
        ultimoMovimientoEn: new Date().toISOString(),
        version: payload.version + 1
      };
    });
  },

  async registrarEntradaStock(_payload: EntradaStockPayload, _rol: SupportRole): Promise<RepuestoDTO> {
    throw deferredSupportError('RF-068', 'PENDIENTE_ESPECIFICACION', 'El registro de entradas de stock');
  },

  /* --- SCR-024 Base de Conocimientos (R25, Release 2) --- */
  async listarArticulos(
    filters: { q?: string; categoria?: KnowledgeCategory | null; equipo?: string | null },
    signal?: AbortSignal
  ): Promise<ArticuloConocimientoDTO[]> {
    return supportCall(async () => {
      const res = await apiFetch<Array<Record<string, unknown>>>(
        `/conocimiento/articulos${toQuery({ q: filters.q })}`,
        { signal }
      );
      const rows = Array.isArray(res.data) ? res.data : [];
      const equipoFilter = (filters.equipo ?? '').trim().toLowerCase();
      return rows
        .map((r): ArticuloConocimientoDTO => {
          const catRaw = readString(r, 'categoriaFalla', 'categoria_falla').toUpperCase();
          const categoria: KnowledgeCategory =
            catRaw === 'HARDWARE' || catRaw === 'REDES' || catRaw === 'INSTRUMENTAL' || catRaw === 'SOFTWARE' || catRaw === 'SST'
              ? catRaw
              : 'HARDWARE';
          const sintomas = readString(r, 'sintomas');
          const solucion = readString(r, 'solucionPasos', 'solucion_pasos');
          return {
            id: readString(r, 'id'),
            titulo: readString(r, 'titulo'),
            resumen: sintomas.slice(0, 140),
            categoria,
            equipoRelacionado: sintomas,
            tags: [],
            contenidoMarkdown: solucion,
            autorNombre: resolveUserName(readString(r, 'autorId', 'autor_id')),
            actualizadoEn: readString(r, 'creadoEn', 'creado_en'),
            vistas: 0,
            votosUtiles: 0
          };
        })
        .filter((a) => (filters.categoria ? a.categoria === filters.categoria : true))
        .filter((a) => (equipoFilter ? a.equipoRelacionado.toLowerCase().includes(equipoFilter) : true));
    });
  },

  async publicarArticulo(
    payload: CrearArticuloPayload,
    actor: { nombre: string; rol: SupportRole }
  ): Promise<ArticuloConocimientoDTO> {
    return supportCall(async () => {
      const res = await apiFetch<Record<string, unknown>>('/conocimiento/articulos', {
        method: 'POST',
        body: JSON.stringify({
          titulo: payload.titulo,
          categoriaFalla: payload.categoria,
          sintomas: payload.equipoRelacionado || payload.titulo,
          solucionPasos: payload.contenidoMarkdown
        })
      });
      const r = res.data ?? {};
      return {
        id: readString(r, 'id'),
        titulo: readString(r, 'titulo') || payload.titulo,
        resumen: (readString(r, 'sintomas') || payload.equipoRelacionado).slice(0, 140),
        categoria: payload.categoria,
        equipoRelacionado: readString(r, 'sintomas') || payload.equipoRelacionado,
        tags: payload.tags,
        contenidoMarkdown: readString(r, 'solucionPasos', 'solucion_pasos') || payload.contenidoMarkdown,
        autorNombre: actor.nombre,
        actualizadoEn: readString(r, 'creadoEn', 'creado_en') || new Date().toISOString(),
        vistas: 0,
        votosUtiles: 0
      };
    });
  },

  async marcarArticuloUtil(_id: string): Promise<ArticuloConocimientoDTO> {
    throw deferredSupportError('RF-073', 'PENDIENTE_ESPECIFICACION', 'La valoración de artículos');
  }
};
