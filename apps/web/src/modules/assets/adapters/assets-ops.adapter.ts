/**
 * Adaptador HTTP de operación patrimonial de M2 para:
 *   - SCR-012 `/activos/conciliacion` (R12 · RF-069 MVP · RF-049 R2).
 *   - SCR-013 `/activos/movimientos`  (R13 · RF-042 R2 · RF-043 R2 · RF-048 R3).
 *
 * Endpoints reales (apps/api/src/modules/**\/presentation/*.controller.ts, prefijo /api/v1):
 *   GET  /laboratorios                         → listarLaboratorios
 *   GET  /patrimonio/conciliaciones?laboratorioId → obtenerConciliacion (filtra el ejercicio en el cliente)
 *   POST /patrimonio/conciliacion-mef (Idempotency-Key) → importarConteo (códigos SBN del CSV)
 *   GET  /activos?q&disponibilidad&situacionPatrimonial&condicionTecnica&laboratorioId → buscarActivosElegibles
 *
 * Diferidos (501 `FEATURE_DEFERRED`):
 *   listarDiscrepancias, regularizarDiscrepancia, suscribirActa, exportarActa → RF-069 PENDIENTE_ESPECIFICACION (PD-R05)
 *   traslados (listar/registrar/aprobar/recibir/cancelar/papeleta) → RF-042 R2
 *   bajas (listar/registrar/dictamen/autorizar) → RF-043 R2
 *   préstamos (listar/registrar/devolución) → RF-048 R3
 */
import type { AssetSummaryDto, LaboratoryDto, PaginatedResult } from '@sgl-unsch/contracts';
import { apiFetch, toQuery } from '@/shared/api/client';
import { getCurrentSession } from '@/shared/session/session-store';
import { AdapterError, createIdempotencyKey, deferredAdapterError, toAdapterError } from './adapter-core';
import type {
  ActivoOpsDTO,
  AlcanceSesionDTO,
  AmbitoConciliacion,
  AprobarTrasladoInput,
  ArchivoGeneradoDTO,
  AutorizarBajaInput,
  BajasQuery,
  CancelarTrasladoInput,
  ConciliacionDTO,
  DevolucionInput,
  DictamenInput,
  DiscrepanciaDTO,
  DiscrepanciasQuery,
  ExpedienteBajaDTO,
  FormatoExportacion,
  ImportarConteoInput,
  ImportarConteoResult,
  LaboratorioRefDTO,
  PageDTO,
  PrestamoDTO,
  PrestamosQuery,
  RecibirTrasladoInput,
  RegistrarMovimientoInput,
  RegistrarMovimientoResult,
  TipoMovimiento,
  TrasladoDTO,
  TrasladosQuery
} from './assets-ops.types';

/* ===================================================================== */
/*  Interfaz pública                                                      */
/* ===================================================================== */

export interface AssetsOpsAdapter {
  /* ---------- Catálogos ---------- */
  /** GET /api/v1/laboratorios (ámbito de la sesión). */
  listarLaboratorios(signal?: AbortSignal): Promise<LaboratorioRefDTO[]>;
  /** Ejercicios fiscales sugeridos en el selector (el usuario puede escribir otro 2000–2100). */
  ejerciciosSugeridos(): number[];
  /** Alcance de la sesión real: laboratorio a cargo del RESPONSABLE_LAB. */
  obtenerAlcanceSesion(): AlcanceSesionDTO;

  /* ---------- SCR-012 · Conciliación MEF ---------- */
  /** GET /api/v1/patrimonio/conciliaciones?laboratorioId= (RF-069). */
  obtenerConciliacion(ambito: AmbitoConciliacion, signal?: AbortSignal): Promise<ConciliacionDTO>;
  /** Sin endpoint aprobado (PD-R05): la conciliación de la API no devuelve el detalle de discrepancias. */
  listarDiscrepancias(query: DiscrepanciasQuery, signal?: AbortSignal): Promise<PageDTO<DiscrepanciaDTO>>;
  /** POST /api/v1/patrimonio/conciliacion-mef con los códigos SBN del archivo (RF-069). */
  importarConteo(input: ImportarConteoInput, signal?: AbortSignal): Promise<ImportarConteoResult>;
  /** Sin endpoint aprobado (PD-R05). */
  regularizarDiscrepancia(
    ambito: AmbitoConciliacion,
    discrepanciaId: string,
    observacion: string,
    signal?: AbortSignal
  ): Promise<DiscrepanciaDTO>;
  /** Sin endpoint aprobado (PD-R05). */
  suscribirActa(ambito: AmbitoConciliacion, idempotencyKey: string, signal?: AbortSignal): Promise<ConciliacionDTO>;
  /** Sin endpoint aprobado (PD-R05). */
  exportarActa(ambito: AmbitoConciliacion, formato: FormatoExportacion, signal?: AbortSignal): Promise<ArchivoGeneradoDTO>;

  /* ---------- SCR-013 · Movimientos ---------- */
  /** RF-042 (R2). */
  listarTraslados(query: TrasladosQuery, signal?: AbortSignal): Promise<PageDTO<TrasladoDTO>>;
  /** RF-043 (R2). */
  listarBajas(query: BajasQuery, signal?: AbortSignal): Promise<PageDTO<ExpedienteBajaDTO>>;
  /** RF-048 (R3). */
  listarPrestamos(query: PrestamosQuery, signal?: AbortSignal): Promise<PageDTO<PrestamoDTO>>;
  /**
   * Activos elegibles para el tipo de movimiento (INV-ACT-01, INV-ACT-06):
   * disponibilidad = DISPONIBLE y situacion_patrimonial ≠ DE_BAJA; en BAJA exige ACTIVO;
   * en PRESTAMO exige condicion_tecnica = OPERATIVO. GET /api/v1/activos?q=… (RF-016).
   */
  buscarActivosElegibles(tipo: TipoMovimiento, texto: string, signal?: AbortSignal): Promise<ActivoOpsDTO[]>;
  /** TRASLADO → RF-042 (R2) · BAJA → RF-043 (R2) · PRESTAMO → RF-048 (R3). */
  registrarMovimiento(input: RegistrarMovimientoInput, idempotencyKey: string, signal?: AbortSignal): Promise<RegistrarMovimientoResult>;
  /** RF-042 (R2). */
  aprobarTraslado(id: string, input: AprobarTrasladoInput, signal?: AbortSignal): Promise<TrasladoDTO>;
  /** RF-042 (R2). */
  recibirTraslado(id: string, input: RecibirTrasladoInput, signal?: AbortSignal): Promise<TrasladoDTO>;
  /** RF-042 (R2). */
  cancelarTraslado(id: string, input: CancelarTrasladoInput, signal?: AbortSignal): Promise<TrasladoDTO>;
  /** RF-043 (R2). */
  emitirDictamen(id: string, input: DictamenInput, signal?: AbortSignal): Promise<ExpedienteBajaDTO>;
  /** RF-043 (R2). */
  autorizarBaja(id: string, input: AutorizarBajaInput, signal?: AbortSignal): Promise<ExpedienteBajaDTO>;
  /** RF-048 (R3). */
  registrarDevolucion(id: string, input: DevolucionInput, signal?: AbortSignal): Promise<PrestamoDTO>;
  /** RF-042 (R2): papeleta de traslado. */
  descargarPapeleta(id: string, signal?: AbortSignal): Promise<ArchivoGeneradoDTO>;
}

/* ===================================================================== */
/*  Utilidades                                                            */
/* ===================================================================== */

type Row = Record<string, unknown>;

async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw toAdapterError(error);
  }
}

function pick(row: Row, ...keys: string[]): unknown {
  for (const k of keys) if (row[k] !== undefined) return row[k];
  return undefined;
}

function str(v: unknown): string {
  return v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : String(v);
}

function strOrNull(v: unknown): string | null {
  const s = str(v);
  return s === '' ? null : s;
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** `facultad` no viene en `LaboratoryDto` (solo `escuelaId`): queda vacía. */
function mapLabRef(l: LaboratoryDto): LaboratorioRefDTO {
  return { id: l.id, codigo_sala: l.codigoSala, nombre_lab: l.nombreLab, facultad: '' };
}

/** `descripcion` = categoría del activo (la API no tiene campo de descripción). */
function mapActivoOps(a: AssetSummaryDto): ActivoOpsDTO {
  return {
    id: a.id,
    codigo_institucional: a.codigoInstitucional,
    codigo_patrimonial_sbn: a.codigoPatrimonialSbn ?? null,
    descripcion: a.categoria,
    marca: a.marca,
    modelo: a.modelo,
    laboratorio_id: a.laboratorioId,
    condicion_tecnica: a.condicionTecnica as ActivoOpsDTO['condicion_tecnica'],
    disponibilidad: a.disponibilidad as ActivoOpsDTO['disponibilidad'],
    situacion_patrimonial: a.situacionPatrimonial as ActivoOpsDTO['situacion_patrimonial'],
    version: a.version
  };
}

/**
 * Fila de `conciliaciones_patrimoniales` → `ConciliacionDTO`. La API guarda en `resultado`
 * solo `{ totalCodigosSbn, ejercicioFiscal }`: verificados, faltantes, sobrantes, desubicados y
 * pendientes quedan en 0 y `conteo_archivo` en null (no se informan).
 */
function mapConciliacion(row: Row | undefined, ambito: AmbitoConciliacion): ConciliacionDTO {
  if (!row) {
    return {
      ...ambito,
      id: null,
      estado: 'BORRADOR',
      resultado: { total_registrados: 0, verificados: 0, faltantes: 0, sobrantes: 0, desubicados: 0, pendientes_regularizar: 0 },
      hash_acta: null,
      creado_por_id: null,
      creado_en: null,
      suscrita_en: null,
      tiene_conteo: false,
      conteo_archivo: null,
      conteo_cargado_en: null
    };
  }
  const r = (row.resultado ?? {}) as Row;
  const creado = strOrNull(pick(row, 'creadoEn', 'creado_en'));
  return {
    ejercicio_fiscal: num(pick(row, 'ejercicioFiscal', 'ejercicio_fiscal')),
    laboratorio_id: strOrNull(pick(row, 'laboratorioId', 'laboratorio_id')),
    id: str(row.id),
    estado: str(row.estado) === 'SUSCRITA' ? 'SUSCRITA' : 'BORRADOR',
    resultado: {
      total_registrados: num(pick(r, 'totalCodigosSbn', 'total_registrados')),
      verificados: num(r.verificados),
      faltantes: num(r.faltantes),
      sobrantes: num(r.sobrantes),
      desubicados: num(r.desubicados),
      pendientes_regularizar: num(r.pendientes_regularizar)
    },
    hash_acta: strOrNull(pick(row, 'hashActa', 'hash_acta')),
    creado_por_id: strOrNull(pick(row, 'creadoPorId', 'creado_por_id')),
    creado_en: creado,
    suscrita_en: strOrNull(pick(row, 'suscritaEn', 'suscrita_en')),
    tiene_conteo: true,
    conteo_archivo: null,
    conteo_cargado_en: creado
  };
}

/** Códigos SBN (12 dígitos, RN-PAT-01) de un CSV: columna `codigo_patrimonial_sbn` o la primera. */
function extraerCodigosSbn(text: string): string[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];
  const sep = lines[0].includes(';') ? ';' : ',';
  const header = lines[0].split(sep).map((h) => h.replace(/"/g, '').trim().toLowerCase().replace(/[_\s]/g, ''));
  const idx = header.findIndex((h) => h === 'codigopatrimonialsbn' || h === 'codigosbn' || h === 'sbn');
  const col = idx >= 0 ? idx : 0;
  const codes = lines
    .slice(idx >= 0 ? 1 : 0)
    .map((l) => (l.split(sep)[col] ?? '').replace(/"/g, '').trim())
    .filter((c) => /^\d{12}$/.test(c));
  return [...new Set(codes)];
}

function validarAmbito(ambito: AmbitoConciliacion): void {
  if (!Number.isInteger(ambito.ejercicio_fiscal) || ambito.ejercicio_fiscal < 2000 || ambito.ejercicio_fiscal > 2100) {
    throw new AdapterError({
      status: 422,
      code: 'UNPROCESSABLE',
      field: 'ejercicio_fiscal',
      message: 'El ejercicio fiscal debe ser un año entre 2000 y 2100.'
    });
  }
}

function deferredConciliacion(feature: string): AdapterError {
  return deferredAdapterError('RF-069', 'PENDIENTE_ESPECIFICACION', feature);
}

const EMPTY_ACTIVO_OPS: ActivoOpsDTO = {
  id: '',
  codigo_institucional: '',
  codigo_patrimonial_sbn: null,
  descripcion: '',
  marca: '',
  modelo: '',
  laboratorio_id: '',
  condicion_tecnica: 'OPERATIVO',
  disponibilidad: 'DISPONIBLE',
  situacion_patrimonial: 'ACTIVO',
  version: 1
};

function emptyLabRef(id = ''): LaboratorioRefDTO {
  return { id, codigo_sala: '', nombre_lab: '', facultad: '' };
}

async function fetchOpsContext(signal?: AbortSignal): Promise<{
  labsById: Map<string, LaboratorioRefDTO>;
  assetsById: Map<string, ActivoOpsDTO>;
}> {
  const [labsRes, assetsRes] = await Promise.all([
    apiFetch<LaboratoryDto[]>('/laboratorios', { signal }).catch(() => ({ data: [] as LaboratoryDto[] })),
    apiFetch<PaginatedResult<AssetSummaryDto>>('/activos?page=1&pageSize=100', { signal }).catch(() => ({
      data: { items: [] as AssetSummaryDto[] }
    }))
  ]);
  const labsById = new Map((labsRes.data ?? []).map((l) => [l.id, mapLabRef(l)]));
  const assetsById = new Map((assetsRes.data?.items ?? []).map((a) => [a.id, mapActivoOps(a)]));
  return { labsById, assetsById };
}

function mapTrasladoRow(
  row: Row,
  labsById: Map<string, LaboratorioRefDTO>,
  assetsById: Map<string, ActivoOpsDTO>
): TrasladoDTO {
  const activoId = str(pick(row, 'activo_id', 'activoId'));
  const origId = str(pick(row, 'laboratorio_origen_id', 'laboratorioOrigenId'));
  const destId = str(pick(row, 'laboratorio_destino_id', 'laboratorioDestinoId'));
  const creadoEn = str(pick(row, 'creado_en', 'creadoEn')) || new Date().toISOString();
  return {
    id: str(row.id),
    codigo_solicitud: str(pick(row, 'codigo_solicitud', 'codigoSolicitud')) || `TR-${str(row.id).slice(0, 8)}`,
    activo: assetsById.get(activoId) ?? { ...EMPTY_ACTIVO_OPS, id: activoId },
    laboratorio_origen: labsById.get(origId) ?? emptyLabRef(origId),
    laboratorio_destino: labsById.get(destId) ?? emptyLabRef(destId),
    inter_facultad: Boolean(pick(row, 'requiere_aprobacion_admin', 'requiereAprobacionAdmin')),
    estado: (str(row.estado) || 'PENDIENTE_RECEPCION') as TrasladoDTO['estado'],
    motivo: str(row.motivo),
    solicitado_por: str(pick(row, 'solicitado_por_id', 'solicitadoPorId')),
    solicitado_en: creadoEn,
    documento_sustento: strOrNull(pick(row, 'documento_aprobacion', 'documentoAprobacion')),
    aprobado_por: strOrNull(pick(row, 'aprobado_por_id', 'aprobadoPorId')),
    aprobado_en: null,
    recibido_en: str(row.estado) === 'APLICADO' ? strOrNull(pick(row, 'actualizado_en', 'actualizadoEn')) : null,
    cancelado_en: str(row.estado) === 'CANCELADO' ? strOrNull(pick(row, 'actualizado_en', 'actualizadoEn')) : null,
    observacion: null,
    adjunto_nombre: null
  };
}

function mapBajaRow(
  row: Row,
  labsById: Map<string, LaboratorioRefDTO>,
  assetsById: Map<string, ActivoOpsDTO>
): ExpedienteBajaDTO {
  const activoId = str(pick(row, 'activo_id', 'activoId'));
  const activo = assetsById.get(activoId) ?? { ...EMPTY_ACTIVO_OPS, id: activoId };
  const lab = labsById.get(activo.laboratorio_id) ?? emptyLabRef(activo.laboratorio_id);
  const estado = str(row.estado);
  const situacion: ExpedienteBajaDTO['situacion_patrimonial'] =
    estado === 'AUTORIZADA' ? 'DE_BAJA' : estado === 'DENEGADA' ? 'ACTIVO' : 'BAJA_EN_TRAMITE';
  const dictamenResultado = strOrNull(pick(row, 'dictamen_resultado', 'dictamenResultado'));
  return {
    id: str(row.id),
    codigo_expediente: str(pick(row, 'codigo_expediente', 'codigoExpediente')) || `BAJ-${str(row.id).slice(0, 8)}`,
    activo,
    laboratorio: lab,
    situacion_patrimonial: situacion,
    motivo: str(pick(row, 'motivo_solicitud', 'motivoSolicitud')),
    solicitado_por: str(pick(row, 'solicitado_por_id', 'solicitadoPorId')),
    solicitado_en: str(pick(row, 'creado_en', 'creadoEn')) || new Date().toISOString(),
    dictamen: dictamenResultado
      ? {
          numero_informe: dictamenResultado,
          texto: str(pick(row, 'dictamen_observacion', 'dictamenObservacion')),
          emitido_por: str(pick(row, 'dictamen_tecnico_por_id', 'dictamenTecnicoPorId')),
          emitido_en: str(pick(row, 'actualizado_en', 'actualizadoEn'))
        }
      : null,
    numero_resolucion: strOrNull(pick(row, 'resolucion_numero', 'resolucionNumero')),
    autorizado_por: strOrNull(pick(row, 'autorizado_por_id', 'autorizadoPorId')),
    autorizado_en: estado === 'AUTORIZADA' ? strOrNull(pick(row, 'actualizado_en', 'actualizadoEn')) : null,
    adjunto_nombre: null
  };
}

function mapPrestamoRow(
  row: Row,
  labsById: Map<string, LaboratorioRefDTO>,
  assetsById: Map<string, ActivoOpsDTO>
): PrestamoDTO {
  const activoId = str(pick(row, 'activo_id', 'activoId'));
  const labId = str(pick(row, 'laboratorio_id', 'laboratorioId'));
  return {
    id: str(row.id),
    codigo_prestamo: `PRE-${str(row.id).slice(0, 8)}`,
    activo: assetsById.get(activoId) ?? { ...EMPTY_ACTIVO_OPS, id: activoId },
    laboratorio: labsById.get(labId) ?? emptyLabRef(labId),
    prestatario: str(pick(row, 'solicitante_nombre', 'solicitanteNombre')),
    motivo: str(pick(row, 'solicitante_documento', 'solicitanteDocumento')),
    prestado_en: str(pick(row, 'creado_en', 'creadoEn')) || new Date().toISOString(),
    devolucion_prevista: str(pick(row, 'fecha_devolucion_estimada', 'fechaDevolucionEstimada')),
    devuelto_en: strOrNull(pick(row, 'fecha_devolucion_real', 'fechaDevolucionReal')),
    devuelto_con_danos: null
  };
}

/* ===================================================================== */
/*  Implementación                                                        */
/* ===================================================================== */

class AssetsOpsHttpAdapter implements AssetsOpsAdapter {
  async listarLaboratorios(signal?: AbortSignal): Promise<LaboratorioRefDTO[]> {
    return call(async () => {
      const res = await apiFetch<LaboratoryDto[]>('/laboratorios', { signal });
      return (res.data ?? []).filter((l) => l.estaActivo !== false).map(mapLabRef);
    });
  }

  /** Ejercicio en curso y los cuatro anteriores (calculado, sin catálogo fijo). */
  ejerciciosSugeridos(): number[] {
    const y = new Date().getFullYear();
    return [y - 4, y - 3, y - 2, y - 1, y];
  }

  obtenerAlcanceSesion(): AlcanceSesionDTO {
    const s = getCurrentSession();
    return { laboratorio_id: s?.rol === 'RESPONSABLE_LAB' ? s.scope.laboratorioIds?.[0] ?? null : null };
  }

  /* ------------------------------ SCR-012 ------------------------------ */

  /**
   * La API filtra solo por `laboratorioId`: el ejercicio y el ámbito institucional
   * (`laboratorio_id = null`) se filtran en el cliente; se toma la fila más reciente.
   */
  async obtenerConciliacion(ambito: AmbitoConciliacion, signal?: AbortSignal): Promise<ConciliacionDTO> {
    validarAmbito(ambito);
    return call(async () => {
      const res = await apiFetch<Row[]>(`/patrimonio/conciliaciones${toQuery({ laboratorioId: ambito.laboratorio_id })}`, { signal });
      const fila = (res.data ?? []).find(
        (r) =>
          num(pick(r, 'ejercicioFiscal', 'ejercicio_fiscal')) === ambito.ejercicio_fiscal &&
          (strOrNull(pick(r, 'laboratorioId', 'laboratorio_id')) ?? null) === (ambito.laboratorio_id ?? null)
      );
      return mapConciliacion(fila, ambito);
    });
  }

  async listarDiscrepancias(): Promise<PageDTO<DiscrepanciaDTO>> {
    throw deferredConciliacion('El detalle de discrepancias de la conciliación');
  }

  /**
   * Envía los códigos SBN del archivo CSV a `POST /patrimonio/conciliacion-mef` (`suscribir: false`).
   * `.xlsx` no se puede leer sin dependencia nueva → diferido.
   */
  async importarConteo(input: ImportarConteoInput, signal?: AbortSignal): Promise<ImportarConteoResult> {
    validarAmbito(input);
    if (!/\.csv$/i.test(input.archivo.name)) {
      throw deferredConciliacion('La carga del conteo en formato .xlsx');
    }
    const codigosSbn = extraerCodigosSbn(await input.archivo.text());
    if (codigosSbn.length === 0) {
      throw new AdapterError({
        status: 422,
        code: 'UNPROCESSABLE',
        field: 'archivo',
        message: 'El archivo no contiene códigos patrimoniales SBN de 12 dígitos.'
      });
    }
    input.onProgress?.(0);
    const row = await call(async () => {
      const res = await apiFetch<Row>('/patrimonio/conciliacion-mef', {
        method: 'POST',
        body: JSON.stringify({
          ejercicioFiscal: input.ejercicio_fiscal,
          laboratorioId: input.laboratorio_id,
          codigosSbn,
          suscribir: false
        }),
        idempotencyKey: createIdempotencyKey(),
        signal
      });
      return res.data;
    });
    input.onProgress?.(100);
    return {
      conciliacion: mapConciliacion(row, { ejercicio_fiscal: input.ejercicio_fiscal, laboratorio_id: input.laboratorio_id }),
      filas_procesadas: codigosSbn.length
    };
  }

  async regularizarDiscrepancia(): Promise<DiscrepanciaDTO> {
    throw deferredConciliacion('La regularización de discrepancias');
  }

  async suscribirActa(ambito: AmbitoConciliacion, idempotencyKey: string, signal?: AbortSignal): Promise<ConciliacionDTO> {
    validarAmbito(ambito);
    return call(async () => {
      const res = await apiFetch<Row>('/patrimonio/conciliacion-mef', {
        method: 'POST',
        body: JSON.stringify({
          ejercicioFiscal: ambito.ejercicio_fiscal,
          laboratorioId: ambito.laboratorio_id,
          codigosSbn: [],
          suscribir: true
        }),
        idempotencyKey,
        signal
      });
      return mapConciliacion(res.data, ambito);
    });
  }

  async exportarActa(): Promise<ArchivoGeneradoDTO> {
    throw deferredConciliacion('La exportación del acta de conciliación');
  }

  /* ------------------------------ SCR-013 ------------------------------ */

  async listarTraslados(query: TrasladosQuery, signal?: AbortSignal): Promise<PageDTO<TrasladoDTO>> {
    return call(async () => {
      const [res, ctx] = await Promise.all([apiFetch<Row[]>('/traslados', { signal }), fetchOpsContext(signal)]);
      const q = query.texto.trim().toLowerCase();
      const filtered = (Array.isArray(res.data) ? res.data : [])
        .map((r) => mapTrasladoRow(r, ctx.labsById, ctx.assetsById))
        .filter((t) => (query.estado !== 'TODOS' ? t.estado === query.estado : true))
        .filter((t) =>
          q ? `${t.codigo_solicitud} ${t.activo.codigo_institucional} ${t.motivo}`.toLowerCase().includes(q) : true
        );
      return {
        items: filtered.slice(query.first, query.first + query.rows),
        total: filtered.length,
        first: query.first,
        rows: query.rows
      };
    });
  }

  async listarBajas(query: BajasQuery, signal?: AbortSignal): Promise<PageDTO<ExpedienteBajaDTO>> {
    return call(async () => {
      const [res, ctx] = await Promise.all([apiFetch<Row[]>('/bajas', { signal }), fetchOpsContext(signal)]);
      const q = query.texto.trim().toLowerCase();
      const filtered = (Array.isArray(res.data) ? res.data : [])
        .map((r) => mapBajaRow(r, ctx.labsById, ctx.assetsById))
        .filter((b) => (query.estado !== 'TODOS' ? b.situacion_patrimonial === query.estado : true))
        .filter((b) =>
          q ? `${b.codigo_expediente} ${b.activo.codigo_institucional} ${b.motivo}`.toLowerCase().includes(q) : true
        );
      return {
        items: filtered.slice(query.first, query.first + query.rows),
        total: filtered.length,
        first: query.first,
        rows: query.rows
      };
    });
  }

  async listarPrestamos(query: PrestamosQuery, signal?: AbortSignal): Promise<PageDTO<PrestamoDTO>> {
    return call(async () => {
      const [res, ctx] = await Promise.all([apiFetch<Row[]>('/prestamos', { signal }), fetchOpsContext(signal)]);
      const q = query.texto.trim().toLowerCase();
      const filtered = (Array.isArray(res.data) ? res.data : [])
        .map((r) => mapPrestamoRow(r, ctx.labsById, ctx.assetsById))
        .filter((p) => {
          if (query.estado === 'VIGENTE') return p.devuelto_en === null;
          if (query.estado === 'DEVUELTO') return p.devuelto_en !== null;
          return true;
        })
        .filter((p) =>
          q ? `${p.codigo_prestamo} ${p.activo.codigo_institucional} ${p.prestatario}`.toLowerCase().includes(q) : true
        );
      return {
        items: filtered.slice(query.first, query.first + query.rows),
        total: filtered.length,
        first: query.first,
        rows: query.rows
      };
    });
  }

  async buscarActivosElegibles(tipo: TipoMovimiento, texto: string, signal?: AbortSignal): Promise<ActivoOpsDTO[]> {
    return call(async () => {
      const query = toQuery({
        q: texto.trim(),
        disponibilidad: 'DISPONIBLE',
        situacionPatrimonial: tipo === 'BAJA' ? 'ACTIVO' : undefined,
        condicionTecnica: tipo === 'PRESTAMO' ? 'OPERATIVO' : undefined,
        laboratorioId: this.obtenerAlcanceSesion().laboratorio_id,
        page: 1,
        pageSize: 20
      });
      const res = await apiFetch<PaginatedResult<AssetSummaryDto>>(`/activos${query}`, { signal });
      return (res.data.items ?? []).filter((a) => a.situacionPatrimonial !== 'DE_BAJA').map(mapActivoOps);
    });
  }

  async registrarMovimiento(
    input: RegistrarMovimientoInput,
    idempotencyKey: string,
    signal?: AbortSignal
  ): Promise<RegistrarMovimientoResult> {
    return call(async () => {
      const ctx = await fetchOpsContext(signal);
      if (input.tipo === 'TRASLADO') {
        const res = await apiFetch<Row>('/activos/traslados/solicitar', {
          method: 'POST',
          body: JSON.stringify({
            activoId: input.activo_id,
            laboratorioDestinoId: input.laboratorio_destino_id ?? '',
            motivo: input.motivo
          }),
          idempotencyKey,
          signal
        });
        return { tipo: 'TRASLADO', traslado: mapTrasladoRow(res.data, ctx.labsById, ctx.assetsById) };
      }
      if (input.tipo === 'BAJA') {
        const res = await apiFetch<Row>(`/activos/${encodeURIComponent(input.activo_id)}/baja/solicitar`, {
          method: 'POST',
          body: JSON.stringify({ motivoSolicitud: input.motivo }),
          idempotencyKey,
          signal
        });
        return { tipo: 'BAJA', baja: mapBajaRow(res.data, ctx.labsById, ctx.assetsById) };
      }
      const labId =
        ctx.assetsById.get(input.activo_id)?.laboratorio_id ||
        this.obtenerAlcanceSesion().laboratorio_id ||
        (await apiFetch<AssetSummaryDto>(`/activos/${encodeURIComponent(input.activo_id)}`, { signal })).data.laboratorioId;
      const res = await apiFetch<Row>('/prestamos', {
        method: 'POST',
        body: JSON.stringify({
          activoId: input.activo_id,
          laboratorioId: labId,
          solicitanteNombre: input.prestatario ?? '',
          solicitanteDocumento: 'UNSCH',
          fechaDevolucionEstimada: input.devolucion_prevista ?? new Date(Date.now() + 86_400_000).toISOString()
        }),
        idempotencyKey,
        signal
      });
      return { tipo: 'PRESTAMO', prestamo: mapPrestamoRow(res.data, ctx.labsById, ctx.assetsById) };
    });
  }

  async aprobarTraslado(id: string, input: AprobarTrasladoInput, signal?: AbortSignal): Promise<TrasladoDTO> {
    return call(async () => {
      const [res, ctx] = await Promise.all([
        apiFetch<Row>(`/activos/traslados/${encodeURIComponent(id)}/aprobar`, {
          method: 'PATCH',
          body: JSON.stringify({ documentoAprobacion: input.documento_sustento }),
          signal
        }),
        fetchOpsContext(signal)
      ]);
      return mapTrasladoRow(res.data, ctx.labsById, ctx.assetsById);
    });
  }

  async recibirTraslado(id: string, _input: RecibirTrasladoInput, signal?: AbortSignal): Promise<TrasladoDTO> {
    return call(async () => {
      const [res, ctx] = await Promise.all([
        apiFetch<Row>(`/activos/traslados/${encodeURIComponent(id)}/recibir`, {
          method: 'PATCH',
          body: JSON.stringify({}),
          signal
        }),
        fetchOpsContext(signal)
      ]);
      return mapTrasladoRow(res.data, ctx.labsById, ctx.assetsById);
    });
  }

  async cancelarTraslado(id: string, _input: CancelarTrasladoInput, signal?: AbortSignal): Promise<TrasladoDTO> {
    return call(async () => {
      const [res, ctx] = await Promise.all([
        apiFetch<Row>(`/activos/traslados/${encodeURIComponent(id)}/cancelar`, {
          method: 'PATCH',
          body: JSON.stringify({}),
          signal
        }),
        fetchOpsContext(signal)
      ]);
      return mapTrasladoRow(res.data, ctx.labsById, ctx.assetsById);
    });
  }

  private async resolveBajaActivoId(id: string, signal?: AbortSignal): Promise<string> {
    const res = await apiFetch<Row[]>('/bajas', { signal }).catch(() => ({ data: [] as Row[] }));
    const match = (Array.isArray(res.data) ? res.data : []).find(
      (b) => str(b.id) === id || str(pick(b, 'activo_id', 'activoId')) === id
    );
    return match ? str(pick(match, 'activo_id', 'activoId')) || id : id;
  }

  async emitirDictamen(id: string, input: DictamenInput, signal?: AbortSignal): Promise<ExpedienteBajaDTO> {
    return call(async () => {
      const activoId = await this.resolveBajaActivoId(id, signal);
      const [res, ctx] = await Promise.all([
        apiFetch<Row>(`/activos/${encodeURIComponent(activoId)}/baja/dictamen`, {
          method: 'POST',
          body: JSON.stringify({
            resultado: 'IRREPARABLE',
            observacion: `${input.numero_informe}: ${input.texto}`
          }),
          signal
        }),
        fetchOpsContext(signal)
      ]);
      return mapBajaRow(res.data, ctx.labsById, ctx.assetsById);
    });
  }

  async autorizarBaja(id: string, input: AutorizarBajaInput, signal?: AbortSignal): Promise<ExpedienteBajaDTO> {
    return call(async () => {
      const activoId = await this.resolveBajaActivoId(id, signal);
      const [res, ctx] = await Promise.all([
        apiFetch<Row>(`/activos/${encodeURIComponent(activoId)}/baja/autorizar`, {
          method: 'POST',
          body: JSON.stringify({
            resolucionNumero: input.numero_resolucion,
            aprobar: true
          }),
          signal
        }),
        fetchOpsContext(signal)
      ]);
      return mapBajaRow(res.data, ctx.labsById, ctx.assetsById);
    });
  }

  async registrarDevolucion(id: string, input: DevolucionInput, signal?: AbortSignal): Promise<PrestamoDTO> {
    return call(async () => {
      const [res, ctx] = await Promise.all([
        apiFetch<Row>(`/prestamos/${encodeURIComponent(id)}/devolucion`, {
          method: 'PATCH',
          body: JSON.stringify({
            observaciones: input.observacion ?? (input.con_danos ? 'Devuelto con daños' : undefined)
          }),
          signal
        }),
        fetchOpsContext(signal)
      ]);
      return mapPrestamoRow(res.data, ctx.labsById, ctx.assetsById);
    });
  }

  async descargarPapeleta(id: string, signal?: AbortSignal): Promise<ArchivoGeneradoDTO> {
    return call(async () => {
      const res = await apiFetch<Row>(`/traslados/${encodeURIComponent(id)}/papeleta`, { signal });
      const blob = new Blob([JSON.stringify(res.data ?? {}, null, 2)], { type: 'application/json' });
      return { blob, nombre_archivo: `papeleta-traslado-${id}.json` };
    });
  }
}

export const assetsOpsAdapter: AssetsOpsAdapter = new AssetsOpsHttpAdapter();

export { createIdempotencyKey };
