/**
 * Adaptador HTTP de M2 (assets) para las pantallas internas SCR-007..011 (rutas R07–R11).
 *
 * Endpoints reales (apps/api/src/modules/**\/presentation/*.controller.ts, prefijo /api/v1):
 *   GET    /auth/me (vía session-store)               → obtenerSesion
 *   GET    /activos?q&laboratorioId&categoria&condicionTecnica&disponibilidad&situacionPatrimonial&page&pageSize
 *                                                     → listarActivos (R07)
 *   GET    /catalogos/categorias                      → listarCategorias
 *   GET    /laboratorios                              → listarLaboratorios
 *   GET    /academico/laboratorios/{id}/puestos       → listarPuestos (R08)
 *   GET    /configuracion/tipos-laboratorio           → obtenerEsquema (RF-060)
 *   POST   /activos               (Idempotency-Key)   → crearActivo (R08)
 *   GET    /activos/{id}          (ETag = version)    → obtenerActivo (R09/R10)
 *   PATCH  /activos/{id}          (If-Match)          → actualizarActivo (R10)
 *   PATCH  /activos/{id}/ubicacion (If-Match)         → actualizarActivo, si cambia la ubicación
 *   PATCH  /activos/{id}/estado   (If-Match)          → cambiarEstado (R09)
 *   GET    /activos/{id}/qr                           → obtenerQr (R09)
 *   GET    /activos/{id}/historial                    → obtenerHistorial (R09)
 *   GET    /activos/importar/plantilla                → descargarPlantilla (R11, CSV)
 *   POST   /activos/importar/prevalidar               → prevalidarLote (R11, JSON con filas)
 *   POST   /activos/importar/confirmar (Idempotency-Key) → confirmarLote (R11)
 *
 * Diferidos (error 501 `FEATURE_DEFERRED`): exportarActivos (RF-035, R2),
 * obtenerMantenimientos (RF-015, PENDIENTE_ESPECIFICACION · PD-R05),
 * obtenerDepreciacion (RF-064, R2), plantilla `.xlsx` y lote `.xlsx` (RF-041, PENDIENTE_ESPECIFICACION).
 *
 * Los componentes consumen SOLO la interfaz `AssetsAdapter`; su forma no cambia respecto del stub.
 */
import type {
  AssetCategoryDto,
  AssetDetailDto,
  AssetSummaryDto,
  LaboratoryDto,
  PaginatedResult
} from '@sgl-unsch/contracts';
import { ApiClientError, apiFetch, apiFetchWithMeta, toQuery } from '@/shared/api/client';
import { getCurrentSession } from '@/shared/session/session-store';
import {
  AdapterError,
  deferredAdapterError,
  isAdapterError,
  toAdapterError,
  type ErrorOverrides
} from './adapter-core';
import type {
  ActivoDetalleDTO,
  ActivoResumenDTO,
  ActualizarActivoPayload,
  AtributoEsquemaDTO,
  CambioEstadoPayload,
  CategoriaDTO,
  ConfirmacionLoteDTO,
  ConflictoVersionDetalle,
  CrearActivoPayload,
  CrearActivoResultado,
  DepreciacionDTO,
  EspecificacionesTecnicas,
  EsquemaAtributosDTO,
  EventoHistorialDTO,
  FilaPrevalidadaDTO,
  LaboratorioDTO,
  ListarActivosParams,
  MantenimientoDTO,
  PaginaDTO,
  PrevalidacionLoteDTO,
  PuestoDTO,
  QrEtiquetaDTO,
  SesionContextoDTO,
  TipoEventoHistorial,
  TipoLaboratorio
} from './assets.types';

export * from './assets.types';

export interface RequestOptions {
  signal?: AbortSignal;
}

export interface ProgressOptions extends RequestOptions {
  /** Progreso 0–100 de la operación (subida / ejecución). */
  onProgress?: (percent: number) => void;
}

export interface AssetsAdapter {
  obtenerSesion(opts?: RequestOptions): Promise<SesionContextoDTO>;
  listarActivos(params: ListarActivosParams, opts?: RequestOptions): Promise<PaginaDTO<ActivoResumenDTO>>;
  exportarActivos(params: ListarActivosParams, ids?: string[], opts?: RequestOptions): Promise<Blob>;
  listarCategorias(opts?: RequestOptions): Promise<CategoriaDTO[]>;
  listarLaboratorios(opts?: RequestOptions): Promise<LaboratorioDTO[]>;
  listarPuestos(laboratorioId: string, opts?: RequestOptions): Promise<PuestoDTO[]>;
  obtenerEsquema(tipo: TipoLaboratorio, opts?: RequestOptions): Promise<EsquemaAtributosDTO>;
  crearActivo(
    payload: CrearActivoPayload,
    opts: RequestOptions & { idempotencyKey: string }
  ): Promise<CrearActivoResultado>;
  obtenerActivo(id: string, opts?: RequestOptions): Promise<ActivoDetalleDTO>;
  /** Lanza `AdapterError<ConflictoVersionDetalle>` con status 412 si `ifMatch` no es la versión vigente. */
  actualizarActivo(
    id: string,
    payload: ActualizarActivoPayload,
    opts: RequestOptions & { ifMatch: number }
  ): Promise<ActivoDetalleDTO>;
  cambiarEstado(
    id: string,
    payload: CambioEstadoPayload,
    opts: RequestOptions & { ifMatch: number }
  ): Promise<ActivoDetalleDTO>;
  obtenerQr(id: string, opts?: RequestOptions): Promise<QrEtiquetaDTO>;
  obtenerHistorial(id: string, opts?: RequestOptions): Promise<EventoHistorialDTO[]>;
  obtenerMantenimientos(
    id: string,
    page: number,
    limit: number,
    opts?: RequestOptions
  ): Promise<PaginaDTO<MantenimientoDTO>>;
  obtenerDepreciacion(id: string, opts?: RequestOptions): Promise<DepreciacionDTO | null>;
  descargarPlantilla(formato: 'csv' | 'xlsx', opts?: RequestOptions): Promise<Blob>;
  prevalidarLote(
    input: { archivo: File; laboratorio_id: string; hash_sha256: string },
    opts?: ProgressOptions
  ): Promise<PrevalidacionLoteDTO>;
  confirmarLote(
    hashLote: string,
    opts: ProgressOptions & { idempotencyKey: string }
  ): Promise<ConfirmacionLoteDTO>;
}

/* =============================== Utilidades =============================== */

const ASSET_ERRORS: ErrorOverrides = {
  404: { code: 'ASSET_NOT_FOUND', message: 'El activo solicitado no existe o fue retirado.' }
};

/** BOM para que Excel abra el CSV como UTF-8. */
const UTF8_BOM = String.fromCharCode(0xfeff);

/**
 * Convierte el 422 `IMPORT_ROW_ERRORS` de la prevalidación en un lote con errores (sin hash: no se puede
 * confirmar). Devuelve `null` si el error es de otra clase.
 */
function loteRechazado(
  error: unknown,
  filas: Array<{ codigoInstitucional: string; categoria: string; marca: string; modelo: string; numeroSerie: string | null }>,
  nombreArchivo: string,
  laboratorioId: string
): PrevalidacionLoteDTO | null {
  if (!(error instanceof ApiClientError) || error.statusCode !== 422) return null;
  const detalle = error.errorDetails.errores;
  if (error.errorDetails.code !== 'IMPORT_ROW_ERRORS' || !Array.isArray(detalle)) return null;
  const errores = detalle.map((e) => ({ fila: e.fila, columna: e.columna, mensaje: e.mensaje }));
  const porFila = new Map<number, typeof errores>();
  for (const e of errores) porFila.set(e.fila, [...(porFila.get(e.fila) ?? []), e]);
  const filasDto: FilaPrevalidadaDTO[] = filas.map((f, i) => {
    const erroresFila = porFila.get(i + 2) ?? [];
    return {
      fila: i + 2,
      codigo_institucional: f.codigoInstitucional,
      categoria: f.categoria,
      marca: f.marca,
      modelo: f.modelo,
      numero_serie: f.numeroSerie,
      valida: erroresFila.length === 0,
      errores: erroresFila
    };
  });
  return {
    hash_lote: '',
    nombre_archivo: nombreArchivo,
    total_filas: filas.length,
    filas_validas: filasDto.filter((f) => f.valida).length,
    filas: filasDto,
    errores,
    expira_en: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    laboratorio_id: laboratorioId
  };
}

async function call<T>(fn: () => Promise<T>, overrides?: ErrorOverrides): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw toAdapterError(error, overrides);
  }
}

type Row = Record<string, unknown>;

/** Lee un campo aceptando camelCase o snake_case (varios endpoints devuelven filas SQL crudas). */
function pick(row: Row, ...keys: string[]): unknown {
  for (const k of keys) if (row[k] !== undefined) return row[k];
  return undefined;
}

function str(v: unknown): string {
  return v === null || v === undefined ? '' : String(v);
}

function strOrNull(v: unknown): string | null {
  return v === null || v === undefined || v === '' ? null : String(v);
}

function toIso(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  return str(v);
}

function toSpecs(raw: Record<string, unknown> | null | undefined): EspecificacionesTecnicas {
  const out: EspecificacionesTecnicas = {};
  for (const [k, v] of Object.entries(raw ?? {})) {
    out[k] = typeof v === 'number' || typeof v === 'string' ? v : v === null || v === undefined ? null : JSON.stringify(v);
  }
  return out;
}

function mapLaboratorio(l: LaboratoryDto): LaboratorioDTO {
  const piso = Number.parseInt(String(l.piso ?? ''), 10);
  return {
    id: l.id,
    codigo_sala: l.codigoSala,
    nombre_lab: l.nombreLab,
    pabellon: l.pabellon ?? '',
    // `piso` llega como texto; si no es numérico se usa 0 (sin piso declarado).
    piso: Number.isFinite(piso) ? piso : 0,
    tipo_laboratorio: (l.tipoLaboratorio ?? '') as TipoLaboratorio
  };
}

function mapCategoria(c: AssetCategoryDto): CategoriaDTO {
  return { codigo: c.codigo, nombre: c.nombre, requiere_serie: c.requiereSerie };
}

function mapPuesto(row: Row, laboratorioId: string): PuestoDTO {
  return {
    id: str(pick(row, 'id')),
    laboratorio_id: str(pick(row, 'laboratorioId', 'laboratorio_id')) || laboratorioId,
    codigo_puesto: str(pick(row, 'codigoPuesto', 'codigo_puesto'))
  };
}

interface Enrichment {
  categorias: Map<string, string>;
  labs: Map<string, LaboratorioDTO>;
  puestos: Map<string, string>;
}

function toResumen(a: AssetSummaryDto, ctx: Enrichment): ActivoResumenDTO {
  const lab = ctx.labs.get(a.laboratorioId);
  return {
    id: a.id,
    codigo_institucional: a.codigoInstitucional,
    codigo_patrimonial_sbn: a.codigoPatrimonialSbn ?? null,
    categoria: a.categoria,
    categoria_nombre: ctx.categorias.get(a.categoria) ?? a.categoria,
    marca: a.marca,
    modelo: a.modelo,
    numero_serie: a.numeroSerie ?? null,
    condicion_tecnica: a.condicionTecnica as ActivoResumenDTO['condicion_tecnica'],
    disponibilidad: a.disponibilidad as ActivoResumenDTO['disponibilidad'],
    situacion_patrimonial: a.situacionPatrimonial as ActivoResumenDTO['situacion_patrimonial'],
    laboratorio_id: a.laboratorioId,
    nombre_lab: a.nombreLaboratorio ?? lab?.nombre_lab ?? '',
    codigo_sala: lab?.codigo_sala ?? '',
    puesto_id: a.puestoId ?? null,
    codigo_puesto: a.puestoId ? ctx.puestos.get(a.puestoId) ?? null : null,
    actualizado_en: a.actualizadoEn
  };
}

/**
 * Ficha del activo. La API no devuelve: nombre del custodio (solo su id), versión del esquema,
 * notas internas, valor de adquisición, vida útil ni garantía → quedan `''`, `0` o `null`.
 */
function toDetalle(a: AssetDetailDto, ctx: Enrichment, etagVersion?: number): ActivoDetalleDTO {
  const lab = ctx.labs.get(a.laboratorioId);
  return {
    ...toResumen(a, ctx),
    fecha_adquisicion: a.fechaAdquisicion ?? null,
    pabellon: lab?.pabellon ?? '',
    posicion_fisica: a.posicionFisica ?? null,
    responsable_custodio_nombre: '',
    tipo_laboratorio: (lab?.tipo_laboratorio ?? '') as TipoLaboratorio,
    esquema_atributos_id: a.esquemaAtributosId ?? '',
    esquema_version: 0,
    especificaciones_tecnicas: toSpecs(a.especificacionesTecnicas),
    notas_internas: null,
    token_publico_qr: a.tokenPublicoQr,
    version: typeof a.version === 'number' ? a.version : etagVersion ?? 0,
    valor_adquisicion: null,
    vida_util_anios: null,
    garantia_hasta: null
  };
}

function versionFromEtag(etag: string | null): number | undefined {
  if (!etag) return undefined;
  const n = Number.parseInt(etag.replace(/^W\//, '').replace(/"/g, ''), 10);
  return Number.isFinite(n) ? n : undefined;
}

/** `eventos_dominio.tipo_evento` → tipo de la línea de tiempo. */
function tipoEvento(raw: string): TipoEventoHistorial {
  const t = raw.toUpperCase();
  if (t.startsWith('ALTA')) return 'ALTA';
  if (t.includes('TRASLADO') || t.includes('UBICACION')) return 'TRASLADO';
  if (t.includes('CUSTODI')) return 'CUSTODIA';
  if (t.includes('ESTADO')) return 'CAMBIO_ESTADO';
  return 'EDICION';
}

/* ------------------------------ Esquema (RF-060) ------------------------------ */

function mapAtributos(esquema: Row): AtributoEsquemaDTO[] {
  if (Array.isArray(esquema.atributos)) return esquema.atributos as AtributoEsquemaDTO[];
  const props = (esquema.properties ?? {}) as Record<string, Row>;
  const required = Array.isArray(esquema.required) ? (esquema.required as string[]) : [];
  return Object.entries(props).map(([clave, p]) => {
    const opciones = Array.isArray(p.enum) ? (p.enum as unknown[]).map(String) : undefined;
    const tipo: AtributoEsquemaDTO['tipo'] = opciones
      ? 'opcion'
      : p.type === 'number' || p.type === 'integer'
        ? 'numero'
        : 'texto';
    const attr: AtributoEsquemaDTO = { clave, etiqueta: str(p.title) || clave, tipo, requerido: required.includes(clave) };
    if (opciones) attr.opciones = opciones;
    if (typeof p.pattern === 'string') attr.patron = p.pattern;
    if (typeof p.minimum === 'number') attr.minimo = p.minimum;
    if (typeof p.maximum === 'number') attr.maximo = p.maximum;
    if (typeof p.unit === 'string') attr.unidad = p.unit;
    if (p.sensitive === true || p.sensible === true) attr.sensible = true;
    return attr;
  });
}

/* ------------------------------ Importación (RF-041) ------------------------------ */

/** CSV con comillas dobles; separador `,` o `;` (el de la cabecera). */
function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? '';
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

const COLUMNAS: Record<string, string> = {
  codigoinstitucional: 'codigoInstitucional',
  codigopatrimonialsbn: 'codigoPatrimonialSbn',
  categoria: 'categoria',
  marca: 'marca',
  modelo: 'modelo',
  numeroserie: 'numeroSerie',
  posicionfisica: 'posicionFisica',
  fechaadquisicion: 'fechaAdquisicion'
};

function normalizarSerie(serie: string | null): string | null {
  if (!serie) return null;
  const s = serie.trim();
  return ['S/N', 'N/A', 'SN', 'NA', '-'].includes(s.toUpperCase()) ? null : s;
}

/* =============================== Implementación =============================== */

export function createHttpAssetsAdapter(): AssetsAdapter {
  // Catálogos auxiliares para completar nombres (sin señal: se comparten entre llamadas).
  let categoriasMemo: Promise<Map<string, string>> | null = null;
  let labsMemo: Promise<Map<string, LaboratorioDTO>> | null = null;

  function categoriasMap(): Promise<Map<string, string>> {
    categoriasMemo ??= apiFetch<AssetCategoryDto[]>('/catalogos/categorias')
      .then((r) => new Map((r.data ?? []).map((c) => [c.codigo, c.nombre])))
      .catch(() => {
        categoriasMemo = null;
        return new Map<string, string>();
      });
    return categoriasMemo;
  }

  function labsMap(): Promise<Map<string, LaboratorioDTO>> {
    labsMemo ??= apiFetch<LaboratoryDto[]>('/laboratorios')
      .then((r) => new Map((r.data ?? []).map((l) => [l.id, mapLaboratorio(l)])))
      .catch(() => {
        labsMemo = null;
        return new Map<string, LaboratorioDTO>();
      });
    return labsMemo;
  }

  async function enrichmentFor(asset: AssetDetailDto, signal?: AbortSignal): Promise<Enrichment> {
    const [categorias, lab, puestos] = await Promise.all([
      categoriasMap(),
      apiFetch<LaboratoryDto>(`/laboratorios/${encodeURIComponent(asset.laboratorioId)}`, { signal })
        .then((r) => mapLaboratorio(r.data))
        .catch(() => null),
      asset.puestoId
        ? apiFetch<Row[]>(`/academico/laboratorios/${encodeURIComponent(asset.laboratorioId)}/puestos`, { signal })
            .then((r) => new Map((r.data ?? []).map((p) => [str(p.id), str(pick(p, 'codigoPuesto', 'codigo_puesto'))])))
            .catch(() => new Map<string, string>())
        : Promise.resolve(new Map<string, string>())
    ]);
    if (signal?.aborted) throw new DOMException('Abortado', 'AbortError');
    return { categorias, labs: new Map(lab ? [[lab.id, lab]] : []), puestos };
  }

  async function fetchDetalle(id: string, signal?: AbortSignal): Promise<ActivoDetalleDTO> {
    const res = await apiFetchWithMeta<AssetDetailDto>(`/activos/${encodeURIComponent(id)}`, { signal });
    return toDetalle(res.data, await enrichmentFor(res.data, signal), versionFromEtag(res.etag));
  }

  /** Añade la versión vigente al 412 para que la pantalla resuelva el conflicto. */
  async function withConflictDetail(error: unknown, id: string): Promise<unknown> {
    const e = toAdapterError(error, ASSET_ERRORS);
    if (!isAdapterError(e) || e.status !== 412) return e;
    const actual = await fetchDetalle(id).catch(() => null);
    if (!actual) return e;
    return new AdapterError<ConflictoVersionDetalle>({
      status: 412,
      code: e.code,
      message: e.message,
      traceId: e.traceId,
      field: e.field,
      detail: { actual }
    });
  }

  return {
    /** Sesión real (`GET /auth/me` cargado por `SessionProvider`). Sin sesión: `TECNICO` (mínimo privilegio). */
    async obtenerSesion() {
      const s = getCurrentSession();
      return {
        rol: s?.rol ?? 'TECNICO',
        nombre: s?.usuario.nombreCompleto ?? '',
        laboratorios_ambito: s?.scope.laboratorioIds ?? []
      };
    },

    /**
     * `GET /activos`. La API filtra por una sola `categoria` y ordena siempre por `actualizado_en DESC`:
     * con varias categorías se filtra la página recibida en el cliente (el `total` es el del servidor)
     * y `sort` no se envía. `codigo_puesto` queda `null` (el listado no trae el código del puesto).
     */
    async listarActivos(params, opts) {
      return call(async () => {
        const categorias = params.categorias ?? [];
        const query = toQuery({
          q: params.q?.trim(),
          laboratorioId: params.laboratorio_id,
          categoria: categorias.length === 1 ? categorias[0] : undefined,
          condicionTecnica: params.condicion_tecnica,
          disponibilidad: params.disponibilidad,
          situacionPatrimonial: params.situacion_patrimonial,
          page: params.page,
          pageSize: params.limit
        });
        const [res, cats, labs] = await Promise.all([
          apiFetch<PaginatedResult<AssetSummaryDto>>(`/activos${query}`, { signal: opts?.signal }),
          categoriasMap(),
          labsMap()
        ]);
        const ctx: Enrichment = { categorias: cats, labs, puestos: new Map() };
        const page = res.data;
        const items = (page.items ?? [])
          .filter((a) => categorias.length <= 1 || categorias.includes(a.categoria))
          .map((a) => toResumen(a, ctx));
        return { items, total: page.total, page: page.page, limit: page.pageSize };
      });
    },

    /** RF-035 (Release 2): exportación CSV de inventario vía GET /api/v1/exportacion/activos. */
    async exportarActivos(_filtros, _columnas, opts) {
      return call(async () => {
        const res = await apiFetch<{ csv?: string }>('/exportacion/activos', { signal: opts?.signal });
        return new Blob([UTF8_BOM, res.data?.csv ?? ''], { type: 'text/csv;charset=utf-8' });
      });
    },

    async listarCategorias(opts) {
      return call(async () => {
        const res = await apiFetch<AssetCategoryDto[]>('/catalogos/categorias', { signal: opts?.signal });
        return (res.data ?? []).filter((c) => c.estaActiva !== false).map(mapCategoria);
      });
    },

    async listarLaboratorios(opts) {
      return call(async () => {
        const res = await apiFetch<LaboratoryDto[]>('/laboratorios', { signal: opts?.signal });
        return (res.data ?? []).filter((l) => l.estaActivo !== false).map(mapLaboratorio);
      });
    },

    async listarPuestos(laboratorioId, opts) {
      return call(async () => {
        const res = await apiFetch<Row[]>(`/academico/laboratorios/${encodeURIComponent(laboratorioId)}/puestos`, {
          signal: opts?.signal
        });
        return (res.data ?? []).map((p) => mapPuesto(p, laboratorioId));
      });
    },

    /** Esquema vigente (mayor `version_esquema`) del tipo de laboratorio: `GET /configuracion/tipos-laboratorio`. */
    async obtenerEsquema(tipo, opts) {
      return call(async () => {
        const res = await apiFetch<{ types?: Row[]; schemas?: Row[] }>('/configuracion/tipos-laboratorio', {
          signal: opts?.signal
        });
        const schemas = (res.data?.schemas ?? [])
          .filter((s) => str(pick(s, 'tipoLaboratorio', 'tipo_laboratorio')) === tipo)
          .sort((a, b) => Number(pick(b, 'versionEsquema', 'version_esquema')) - Number(pick(a, 'versionEsquema', 'version_esquema')));
        const vigente = schemas[0];
        if (!vigente) {
          throw new AdapterError({ status: 404, code: 'NOT_FOUND', message: 'No existe esquema vigente para el tipo de laboratorio.' });
        }
        return {
          id: str(vigente.id),
          tipo_laboratorio: tipo,
          version_esquema: Number(pick(vigente, 'versionEsquema', 'version_esquema')),
          atributos: mapAtributos((vigente.esquema ?? {}) as Row)
        };
      });
    },

    /**
     * `POST /activos` con `Idempotency-Key`. `garantia_hasta` y `adjuntos` no forman parte de
     * `CreateAssetBodyDto`: no se envían.
     */
    async crearActivo(payload, opts) {
      return call(async () => {
        const body = {
          codigoInstitucional: payload.codigo_institucional.trim().toUpperCase(),
          codigoPatrimonialSbn: payload.codigo_patrimonial_sbn || null,
          categoria: payload.categoria,
          marca: payload.marca.trim(),
          modelo: payload.modelo.trim(),
          numeroSerie: normalizarSerie(payload.numero_serie),
          laboratorioId: payload.laboratorio_id,
          puestoId: payload.puesto_id || null,
          posicionFisica: payload.posicion_fisica || null,
          esquemaAtributosId: payload.esquema_atributos_id || null,
          especificacionesTecnicas: payload.especificaciones_tecnicas ?? {},
          fechaAdquisicion: payload.fecha_adquisicion || null
        };
        const res = await apiFetch<AssetDetailDto>('/activos', {
          method: 'POST',
          body: JSON.stringify(body),
          idempotencyKey: opts.idempotencyKey,
          signal: opts.signal
        });
        return {
          id: res.data.id,
          codigo_institucional: res.data.codigoInstitucional,
          token_publico_qr: res.data.tokenPublicoQr
        };
      }, { 409: { code: 'DUPLICATE_ASSET_CODE' } });
    },

    async obtenerActivo(id, opts) {
      return call(() => fetchDetalle(id, opts?.signal), ASSET_ERRORS);
    },

    /**
     * `PATCH /activos/{id}` (marca, modelo, numeroSerie, especificacionesTecnicas) con `If-Match`;
     * si el parche toca laboratorio, puesto o posición, después `PATCH /activos/{id}/ubicacion` con la
     * versión nueva (se completa con la ubicación vigente para no borrar campos). La API no permite
     * cambiar `categoria` en la edición: ese campo se ignora.
     */
    async actualizarActivo(id, payload, opts) {
      const signal = opts.signal;
      try {
        let version = opts.ifMatch;
        let current: AssetDetailDto | null = null;
        const tecnico: Record<string, unknown> = {};
        if (payload.marca !== undefined) tecnico.marca = payload.marca;
        if (payload.modelo !== undefined) tecnico.modelo = payload.modelo;
        if (payload.numero_serie !== undefined) tecnico.numeroSerie = normalizarSerie(payload.numero_serie);
        if (payload.especificaciones_tecnicas !== undefined) tecnico.especificacionesTecnicas = payload.especificaciones_tecnicas;

        if (Object.keys(tecnico).length > 0) {
          const res = await apiFetchWithMeta<AssetDetailDto>(`/activos/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            body: JSON.stringify(tecnico),
            ifMatch: version,
            signal
          });
          current = res.data;
          version = res.data.version ?? versionFromEtag(res.etag) ?? version + 1;
        }

        const tocaUbicacion =
          payload.laboratorio_id !== undefined || payload.puesto_id !== undefined || payload.posicion_fisica !== undefined;
        if (tocaUbicacion) {
          if (!current) {
            current = (await apiFetchWithMeta<AssetDetailDto>(`/activos/${encodeURIComponent(id)}`, { signal })).data;
          }
          const res = await apiFetchWithMeta<AssetDetailDto>(`/activos/${encodeURIComponent(id)}/ubicacion`, {
            method: 'PATCH',
            body: JSON.stringify({
              laboratorioId: payload.laboratorio_id ?? current.laboratorioId,
              puestoId: payload.puesto_id !== undefined ? payload.puesto_id : current.puestoId ?? null,
              posicionFisica: payload.posicion_fisica !== undefined ? payload.posicion_fisica : current.posicionFisica ?? null
            }),
            ifMatch: version,
            signal
          });
          current = res.data;
        }

        if (!current) return await fetchDetalle(id, signal);
        return toDetalle(current, await enrichmentFor(current, signal));
      } catch (error) {
        throw await withConflictDetail(error, id);
      }
    },

    async cambiarEstado(id, payload, opts) {
      try {
        const res = await apiFetchWithMeta<AssetDetailDto>(`/activos/${encodeURIComponent(id)}/estado`, {
          method: 'PATCH',
          body: JSON.stringify({ eje: payload.eje, valor: payload.valor, motivo: payload.motivo }),
          ifMatch: opts.ifMatch,
          signal: opts.signal
        });
        return toDetalle(res.data, await enrichmentFor(res.data, opts.signal), versionFromEtag(res.etag));
      } catch (error) {
        throw await withConflictDetail(error, id);
      }
    },

    /** `GET /activos/{id}/qr`: la imagen es el SVG que genera la API, servido como data URL. */
    async obtenerQr(id, opts) {
      return call(async () => {
        const res = await apiFetch<{ codigoInstitucional: string; tokenPublicoQr: string; urlPublica: string; svg?: string }>(
          `/activos/${encodeURIComponent(id)}/qr`,
          { signal: opts?.signal }
        );
        const d = res.data;
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        return {
          token_publico_qr: d.tokenPublicoQr,
          url_publica: /^https?:/i.test(d.urlPublica) ? d.urlPublica : `${origin}${d.urlPublica}`,
          imagen_url: d.svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(d.svg)}` : '',
          codigo_institucional: d.codigoInstitucional
        };
      }, ASSET_ERRORS);
    },

    /**
     * `GET /activos/{id}/historial` (eventos de dominio). `actor` es el id del usuario o el actor de
     * sistema: la API no devuelve nombres.
     */
    async obtenerHistorial(id, opts) {
      return call(async () => {
        const res = await apiFetch<{ eventos?: Row[] } | Row[]>(`/activos/${encodeURIComponent(id)}/historial`, {
          signal: opts?.signal
        });
        const eventos = Array.isArray(res.data) ? res.data : res.data?.eventos ?? [];
        return eventos.map((e) => {
          const tipoRaw = str(pick(e, 'tipoEvento', 'tipo_evento'));
          return {
            id: str(e.id),
            tipo: tipoEvento(tipoRaw),
            fecha: toIso(pick(e, 'ocurridoEn', 'ocurrido_en')),
            actor: str(pick(e, 'usuarioId', 'usuario_id') ?? pick(e, 'actorSistema', 'actor_sistema')),
            descripcion: str(pick(e, 'motivo')) || tipoRaw,
            valor_previo: strOrNull(pick(e, 'estadoPrevio', 'estado_previo')),
            valor_nuevo: strOrNull(pick(e, 'estadoNuevo', 'estado_nuevo'))
          };
        });
      }, ASSET_ERRORS);
    },

    /** Sin endpoint aprobado para el historial de mantenimientos del activo (PD-R05). */
    async obtenerMantenimientos() {
      throw deferredAdapterError('RF-015', 'PENDIENTE_ESPECIFICACION', 'El historial de mantenimientos del activo');
    },

    /** RF-064 / RF-070 (Release 2): TCO y depreciación del activo vía GET /api/v1/analitica/tco/:id. */
    async obtenerDepreciacion(id, opts) {
      return call(async () => {
        const res = await apiFetch<{
          costoAdquisicion?: number;
          costoMantenimientoEstimado?: number;
          tcoTotal?: number;
        }>(`/analitica/tco/${encodeURIComponent(id)}`, { signal: opts?.signal });
        const valorInicial = Number(res.data?.costoAdquisicion ?? 0);
        const acumulado = Number(res.data?.costoMantenimientoEstimado ?? 0);
        return {
          valor_adquisicion: valorInicial,
          vida_util_anios: 5,
          anios_transcurridos: 1,
          depreciacion_anual: Math.round(valorInicial / 5),
          depreciacion_acumulada: acumulado,
          valor_residual: Math.max(0, valorInicial - acumulado),
          release: 'R2'
        };
      }, ASSET_ERRORS);
    },

    /** `GET /activos/importar/plantilla` devuelve `{ filename, content }` (CSV); `.xlsx` no tiene endpoint. */
    async descargarPlantilla(formato, opts) {
      if (formato === 'xlsx') {
        throw deferredAdapterError('RF-041', 'PENDIENTE_ESPECIFICACION', 'La plantilla en formato .xlsx');
      }
      return call(async () => {
        const res = await apiFetch<{ filename?: string; content?: string } | string>('/activos/importar/plantilla', {
          signal: opts?.signal
        });
        const content = typeof res.data === 'string' ? res.data : res.data?.content ?? '';
        return new Blob([UTF8_BOM, content], { type: 'text/csv;charset=utf-8' });
      });
    },

    /**
     * La API espera JSON `{ laboratorioId, nombreArchivo, filas[] }`: el CSV se parsea en el cliente
     * (cabeceras en snake_case o camelCase). `.xlsx` no se puede leer sin dependencia nueva → diferido.
     * La API valida el lote completo (400/422 si alguna fila no cumple): si responde 2xx todas las
     * filas son válidas, por eso `filas[].errores` y `errores` quedan vacíos. `hash_sha256` local se
     * ignora: manda el `hashLote` del servidor.
     */
    async prevalidarLote({ archivo, laboratorio_id }, opts) {
      if (!/\.csv$/i.test(archivo.name)) {
        throw deferredAdapterError('RF-041', 'PENDIENTE_ESPECIFICACION', 'La importación desde .xlsx');
      }
      const rows = parseCsv(await archivo.text());
      if (rows.length < 2) {
        throw new AdapterError({ status: 422, code: 'UNPROCESSABLE', message: 'El archivo no contiene filas de datos bajo la cabecera.' });
      }
      const [header, ...data] = rows;
      const keys = header.map((h) => COLUMNAS[h.toLowerCase().replace(/[_\s]/g, '')] ?? null);
      const filas = data.map((cells) => {
        const f: Record<string, string | null> = {};
        keys.forEach((k, i) => {
          if (k) f[k] = cells[i] ?? '';
        });
        return {
          codigoInstitucional: (f.codigoInstitucional ?? '').toUpperCase(),
          codigoPatrimonialSbn: f.codigoPatrimonialSbn || null,
          categoria: (f.categoria ?? '').toUpperCase(),
          marca: f.marca ?? '',
          modelo: f.modelo ?? '',
          numeroSerie: normalizarSerie(f.numeroSerie ?? null),
          laboratorioId: laboratorio_id,
          posicionFisica: f.posicionFisica || null,
          fechaAdquisicion: f.fechaAdquisicion || null
        };
      });
      opts?.onProgress?.(0);
      let res: { data: { hashLote: string; totalFilas: number; expiraEn: string } };
      try {
        res = await apiFetch<{ hashLote: string; totalFilas: number; expiraEn: string }>('/activos/importar/prevalidar', {
          method: 'POST',
          body: JSON.stringify({ laboratorioId: laboratorio_id, nombreArchivo: archivo.name, filas }),
          signal: opts?.signal
        });
      } catch (error) {
        // RF-041 EX-01: la API rechaza el lote con 422 y el detalle por fila; se muestra en la grilla de errores.
        const rechazo = loteRechazado(error, filas, archivo.name, laboratorio_id);
        if (rechazo) {
          opts?.onProgress?.(100);
          return rechazo;
        }
        throw toAdapterError(error);
      }
      opts?.onProgress?.(100);
      const filasDto: FilaPrevalidadaDTO[] = filas.map((f, i) => ({
        fila: i + 2,
        codigo_institucional: f.codigoInstitucional,
        categoria: f.categoria,
        marca: f.marca,
        modelo: f.modelo,
        numero_serie: f.numeroSerie,
        valida: true,
        errores: []
      }));
      return {
        hash_lote: res.data.hashLote,
        nombre_archivo: archivo.name,
        total_filas: res.data.totalFilas,
        filas_validas: res.data.totalFilas,
        filas: filasDto,
        errores: [],
        expira_en: res.data.expiraEn,
        laboratorio_id
      };
    },

    /**
     * `POST /activos/importar/confirmar` con `Idempotency-Key`. La API devuelve `{ activosCreados, ids }`:
     * no genera PDF de etiquetas (`pdf_qr_url = ''`) ni fecha; `confirmado_en` es el instante en que
     * el cliente recibió la confirmación.
     */
    async confirmarLote(hashLote, opts) {
      return call(async () => {
        opts.onProgress?.(0);
        const res = await apiFetch<{ activosCreados: number; ids: string[] }>('/activos/importar/confirmar', {
          method: 'POST',
          body: JSON.stringify({ hashLote }),
          idempotencyKey: opts.idempotencyKey,
          signal: opts.signal
        });
        opts.onProgress?.(100);
        return {
          hash_lote: hashLote,
          activos_creados: res.data.activosCreados,
          ids: res.data.ids ?? [],
          pdf_qr_url: '',
          confirmado_en: new Date().toISOString()
        };
      }, { 410: { code: 'LOTE_EXPIRADO' } });
    }
  };
}

/** Instancia única usada por las pantallas. */
export const assetsAdapter: AssetsAdapter = createHttpAssetsAdapter();
