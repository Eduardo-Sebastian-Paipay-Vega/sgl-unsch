/**
 * Adaptador del Módulo M6 — Gestión Académica de Laboratorios (P04-7).
 *
 * R34 `/practicas` (MVP: RF-054, RF-055, RF-079) conectado a la API real (`/api/v1`):
 * - GET    /laboratorios                               (catálogo de laboratorios, M1)
 * - GET    /academico/grupos                           (A, F, L)
 * - GET    /materiales/insumos                         (A, F, L; saldos PEPS, M2)
 * - GET    /academico/laboratorios/{id}/puestos        (A, F, L, T)
 * - GET    /academico/sesiones?laboratorioId=          (A, F, L)
 * - POST   /academico/grupos/{id}/matriculas           (A, L; Idempotency-Key)
 * - POST   /academico/sesiones/abrir                   (A, L; Idempotency-Key)
 * - POST   /academico/sesiones/cerrar                  (A, L; If-Match; hash SHA-256 del servidor)
 * - POST   /academico/sesiones/{id}/despacho-insumos   (A, L; Idempotency-Key)
 *
 * Sin endpoint aprobado (PD-R05 → `PENDIENTE_ESPECIFICACION`): `markAttendance`, `regenerateQr`.
 * Diferidos: R35 `/reservas` (RF-062, RF-063 → R2; RF-076 → R3), R36 `/open-lab` (RF-083 → R2),
 * R37 `/bitacora-investigacion` (RF-085 → R2). Lanzan `AcademicAdapterError` 501 `FEATURE_DEFERRED`.
 *
 * La autorización real la decide la API (`DynamicRbacGuard`): el adaptador solo traduce 403.
 * La única excepción es no pedir, con rol TECNICO, catálogos que la API le niega por diseño
 * (`/academico/grupos`, `/materiales/insumos`, `/academico/sesiones`), para no provocar 403
 * en la carga inicial; en ese caso se devuelve lista vacía.
 */
import { apiFetch, toQuery } from '@/shared/api/client';
import {
  DeferredFeatureError,
  isAbortError,
  normalizeApiError,
  type DeferredRelease
} from '@/shared/api/errors';
import { getCurrentRole, type SessionRole } from '@/shared/session/session-store';

/**
 * Modo de simulación heredado del frontend-first. Se conserva solo por compatibilidad de
 * tipos con las pantallas: el adaptador conectado lo ignora (no hay `?simular=`).
 */
export type SimulationMode =
  | 'lento'
  | 'vacio'
  | 'error'
  | 'red'
  | '403'
  | '409'
  | '429'
  | null;

export class AcademicAdapterError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: string;
  readonly correlationId: string;
  readonly field?: string;
  readonly retryAfterSeconds?: number;

  constructor(params: {
    status: number;
    code: string;
    detail: string;
    correlationId?: string;
    field?: string;
    retryAfterSeconds?: number;
  }) {
    super(params.detail);
    this.name = 'AcademicAdapterError';
    this.status = params.status;
    this.code = params.code;
    this.detail = params.detail;
    this.correlationId =
      params.correlationId ?? `unsch-aca-${Date.now().toString(36)}`;
    this.field = params.field;
    this.retryAfterSeconds = params.retryAfterSeconds;
  }
}

export interface AcademicLabDTO {
  id: string;
  codigo: string;
  nombre: string;
  facultad: string;
  escuela: string;
  capacidad_sala: number;
  pabellon: string;
  /** `null` si la API no informa un `tipoLaboratorio` reconocido. */
  tipo: 'COMPUTO' | 'QUIMICA' | 'BIOLOGIA' | 'FISICA' | null;
}

export interface GrupoPracticaDTO {
  id: string;
  laboratorio_id: string;
  periodo_academico: string;
  codigo_asignatura: string;
  nombre_asignatura: string;
  grupo_codigo: string;
  docente_responsable_nombre: string;
}

export type PuestoCondicion = 'HABILITADO' | 'INHABILITADO';

export interface PuestoTrabajoDTO {
  id: string;
  laboratorio_id: string;
  numero_puesto: number;
  etiqueta: string;
  condicion: PuestoCondicion;
  motivo_inhabilitacion?: string;
  asignado_estudiante?: {
    codigo_estudiante: string;
    nombre_estudiante: string;
    asignado_en: string;
  } | null;
}

export interface AsistenciaRegistroDTO {
  id: string;
  codigo_estudiante: string;
  nombre_estudiante: string;
  puesto_etiqueta: string;
  puesto_id: string;
  presente: boolean;
  metodo: 'QR' | 'MANUAL' | 'PENDIENTE';
  registrado_en: string | null;
}

export type SesionEstado = 'ABIERTA' | 'CERRADA';

export interface SesionPracticaDTO {
  id: string;
  grupo_id: string;
  laboratorio_id: string;
  tema_practica: string;
  guia_practica_codigo: string;
  estado: SesionEstado;
  qr_token: string;
  abierta_en: string;
  cerrada_en: string | null;
  hash_bitacora: string | null;
  incidencias_observadas: string;
  asistencias_detalle: AsistenciaRegistroDTO[];
}

export interface InsumoCatalogoDTO {
  id: string;
  codigo: string;
  nombre: string;
  unidad: string;
  stock_disponible: number;
}

export interface DespachoInsumoDTO {
  id: string;
  sesion_id: string;
  insumo_id: string;
  insumo_nombre: string;
  unidad: string;
  cantidad: number;
  observacion: string;
  despachado_en: string;
  despachado_por: string;
}

export type ReservaEstado = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';

export interface ReservaExtraordinariaDTO {
  id: string;
  laboratorio_id: string;
  laboratorio_codigo: string;
  laboratorio_nombre: string;
  facultad: string;
  solicitante_nombre: string;
  escuela: string;
  motivo: string;
  fecha_inicio: string;
  fecha_fin: string;
  aforo_requerido: number;
  capacidad_sala: number;
  estado: ReservaEstado;
  motivo_rechazo?: string;
  readiness_porcentaje: number;
  auditada_en: string | null;
}

export interface ReadinessCheckItem {
  id: string;
  criterio: string;
  cumple: boolean;
  detalle: string;
}

export interface ReadinessAuditDTO {
  referencia_id: string;
  laboratorio_codigo: string;
  laboratorio_nombre: string;
  puestos_habilitados: number;
  puestos_totales: number;
  activos_operativos: number;
  activos_totales: number;
  porcentaje_operatividad: number;
  apto: boolean;
  auditado_en: string;
  checklist: ReadinessCheckItem[];
}

export interface ContingencyAlternativeDTO {
  laboratorio_id: string;
  codigo: string;
  nombre: string;
  facultad: string;
  capacidad_sala: number;
  puestos_habilitados: number;
  coincidencia_equipamiento: number;
  disponible_en_franja: boolean;
}

export interface OpenLabAvailabilityDTO {
  laboratorio_id: string;
  codigo: string;
  nombre: string;
  pabellon: string;
  horario_open_lab: string;
  puestos_totales: number;
  puestos_habilitados: number;
  puestos_ocupados: number;
  puestos_libres: number;
  estado_sala: 'DISPONIBLE' | 'LLENO';
}

export interface OpenLabTurnDTO {
  id: string;
  laboratorio_id: string;
  laboratorio_codigo: string;
  laboratorio_nombre: string;
  codigo_estudiante: string;
  nombre_estudiante: string;
  fecha_inicio: string;
  duracion_horas: 1 | 2;
  puesto_asignado: string;
  estado: 'ACTIVO' | 'FINALIZADO';
}

export interface HighEndEquipmentDTO {
  id: string;
  codigo_patrimonial: string;
  nombre: string;
  marca_modelo: string;
  laboratorio_codigo: string;
  laboratorio_nombre: string;
  horas_acumuladas: number;
  proxima_calibracion: string;
  estado_calibracion: 'VIGENTE' | 'POR_VENCER' | 'VENCIDA';
}

export interface ResearchRunDTO {
  id: string;
  activo_id: string;
  activo_codigo: string;
  activo_nombre: string;
  codigo_proyecto_vri: string;
  investigador_principal: string;
  fecha_corrida: string;
  horas_uso: number;
  temperatura_c: number;
  humedad_relativa: number;
  calibracion_verificada: boolean;
  observaciones: string;
  registrado_en: string;
}

export interface AcademicAdapter {
  getPracticasBootstrap(
    sim?: SimulationMode
  ): Promise<{
    labs: AcademicLabDTO[];
    grupos: GrupoPracticaDTO[];
    insumos: InsumoCatalogoDTO[];
  }>;
  getSeatsAndSession(
    labId: string,
    grupoId: string,
    sim?: SimulationMode
  ): Promise<{
    seats: PuestoTrabajoDTO[];
    session: SesionPracticaDTO | null;
    dispatches: DespachoInsumoDTO[];
  }>;
  assignSeat(payload: {
    grupoId: string;
    puestoId: string;
    codigoEstudiante: string;
    nombreEstudiante: string;
  }): Promise<PuestoTrabajoDTO>;
  openSession(payload: {
    grupoId: string;
    laboratorioId: string;
    temaPractica: string;
    guiaPracticaCodigo: string;
  }): Promise<SesionPracticaDTO>;
  regenerateQr(sessionId: string): Promise<SesionPracticaDTO>;
  markAttendance(payload: {
    sessionId: string;
    codigoEstudiante?: string;
    qrToken?: string;
    presente: boolean;
    metodo: 'QR' | 'MANUAL';
  }): Promise<SesionPracticaDTO>;
  closeSession(payload: {
    sessionId: string;
    incidenciasObservadas: string;
  }): Promise<SesionPracticaDTO>;
  dispatchSupply(payload: {
    sessionId: string;
    insumoId: string;
    cantidad: number;
    observacion: string;
  }): Promise<{
    dispatch: DespachoInsumoDTO;
    updatedStock: number;
  }>;

  getReservas(sim?: SimulationMode): Promise<{
    labs: AcademicLabDTO[];
    reservas: ReservaExtraordinariaDTO[];
  }>;
  createReserva(payload: {
    laboratorioId: string;
    solicitanteNombre: string;
    escuela: string;
    motivo: string;
    fechaInicio: string;
    fechaFin: string;
    aforoRequerido: number;
  }): Promise<ReservaExtraordinariaDTO>;
  updateReservaEstado(payload: {
    reservaId: string;
    estado: 'APROBADA' | 'RECHAZADA';
    motivoRechazo?: string;
  }): Promise<ReservaExtraordinariaDTO>;
  getReadinessAudit(referenciaId: string): Promise<ReadinessAuditDTO>;
  runReadinessAudit(referenciaId: string): Promise<ReadinessAuditDTO>;
  searchContingencyAlternatives(payload: {
    fechaInicio: string;
    fechaFin: string;
    aforoMinimo: number;
    facultad?: string;
  }): Promise<ContingencyAlternativeDTO[]>;

  getOpenLabAvailability(sim?: SimulationMode): Promise<{
    labs: OpenLabAvailabilityDTO[];
    activeTurn: OpenLabTurnDTO | null;
  }>;
  reserveOpenLabTurn(payload: {
    laboratorioId: string;
    codigoEstudiante: string;
    nombreEstudiante: string;
    fechaInicio: string;
    duracionHoras: 1 | 2;
  }): Promise<{
    turn: OpenLabTurnDTO;
    updatedLab: OpenLabAvailabilityDTO;
  }>;

  getResearchLog(sim?: SimulationMode): Promise<{
    equipments: HighEndEquipmentDTO[];
    runs: ResearchRunDTO[];
  }>;
  registerResearchRun(payload: {
    activoId: string;
    codigoProyectoVri: string;
    investigadorPrincipal: string;
    fechaCorrida: string;
    horasUso: number;
    temperaturaC: number;
    humedadRelativa: number;
    calibracionVerificada: boolean;
    observaciones: string;
  }): Promise<{
    run: ResearchRunDTO;
    updatedEquipment: HighEndEquipmentDTO;
  }>;
}

// ---------------------------------------------------------------------------
// Infraestructura del adaptador conectado
// ---------------------------------------------------------------------------

type ApiRow = Record<string, unknown>;

/** Lee un campo aceptando la forma `snake_case` (filas Kysely) o `camelCase` (DTO de contratos). */
function field(row: ApiRow, snake: string, camel?: string): unknown {
  if (row[snake] !== undefined) return row[snake];
  return camel !== undefined ? row[camel] : undefined;
}

function str(row: ApiRow, snake: string, camel?: string): string {
  const v = field(row, snake, camel);
  if (v === null || v === undefined) return '';
  return v instanceof Date ? v.toISOString() : String(v);
}

function strOrNull(row: ApiRow, snake: string, camel?: string): string | null {
  const v = field(row, snake, camel);
  if (v === null || v === undefined || v === '') return null;
  return v instanceof Date ? v.toISOString() : String(v);
}

function num(row: ApiRow, snake: string, camel?: string): number {
  const n = Number(field(row, snake, camel));
  return Number.isFinite(n) ? n : 0;
}

function isRecord(value: unknown): value is ApiRow {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `aca-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** Rol de la sesión real (`GET /auth/me`); sin sesión cargada se asume mínimo privilegio. */
function currentRole(): SessionRole {
  return getCurrentRole() ?? 'TECNICO';
}

/** Traduce cualquier error de `apiFetch` a `AcademicAdapterError` (conserva el correlationId del servidor). */
function toAcademicError(err: unknown): unknown {
  if (isAbortError(err) || err instanceof AcademicAdapterError) return err;
  const n = normalizeApiError(err);
  return new AcademicAdapterError({
    status: n.status,
    code: n.code,
    detail: n.message,
    correlationId: n.traceId,
    field: n.field,
    retryAfterSeconds: n.retryAfterSeconds
  });
}

async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    throw toAcademicError(err);
  }
}

async function getData<T>(endpoint: string): Promise<T> {
  const res = await apiFetch<T>(endpoint);
  return res.data;
}

function deferredError(
  rf: string,
  release: DeferredRelease | 'PENDIENTE_ESPECIFICACION',
  feature: string
): AcademicAdapterError {
  return new AcademicAdapterError({
    status: 501,
    code: 'FEATURE_DEFERRED',
    detail: new DeferredFeatureError(rf, release, feature).message,
    correlationId: 'deferred'
  });
}

// Cachés de datos del servidor (no simulados): versión de sesiones para `If-Match`,
// puestos para construir la respuesta de `assignSeat` e insumos para el despacho.
const sessionVersions = new Map<string, number>();
const seatsCache = new Map<string, PuestoTrabajoDTO>();
const insumosCache = new Map<string, InsumoCatalogoDTO>();

// ---------------------------------------------------------------------------
// Mapeadores API → DTO de pantalla
// ---------------------------------------------------------------------------

const LAB_TIPOS: ReadonlyArray<NonNullable<AcademicLabDTO['tipo']>> = [
  'COMPUTO',
  'QUIMICA',
  'BIOLOGIA',
  'FISICA'
];

/** `LaboratoryDto` (M1). `facultad` y `escuela` quedan vacíos: la API solo expone `escuelaId`. */
function mapLab(row: ApiRow): AcademicLabDTO {
  const tipo = str(row, 'tipo_laboratorio', 'tipoLaboratorio').toUpperCase();
  return {
    id: str(row, 'id'),
    codigo: str(row, 'codigo_sala', 'codigoSala'),
    nombre: str(row, 'nombre_lab', 'nombreLab'),
    facultad: '',
    escuela: '',
    capacidad_sala: num(row, 'capacidad_puestos', 'capacidadPuestos'),
    pabellon: str(row, 'pabellon'),
    tipo: (LAB_TIPOS as readonly string[]).includes(tipo)
      ? (tipo as AcademicLabDTO['tipo'])
      : null
  };
}

function mapGrupo(row: ApiRow): GrupoPracticaDTO {
  return {
    id: str(row, 'id'),
    laboratorio_id: str(row, 'laboratorio_id', 'laboratorioId'),
    periodo_academico: str(row, 'periodo_academico', 'periodoAcademico'),
    codigo_asignatura: str(row, 'codigo_asignatura', 'codigoAsignatura'),
    nombre_asignatura: str(row, 'nombre_asignatura', 'nombreAsignatura'),
    grupo_codigo: str(row, 'grupo_codigo', 'grupoCodigo'),
    docente_responsable_nombre: str(
      row,
      'docente_responsable_nombre',
      'docenteResponsableNombre'
    )
  };
}

/** `SupplyDto` (M2): `stock_disponible` = `saldoTotal` (suma de saldos de lotes PEPS). */
function mapInsumo(row: ApiRow): InsumoCatalogoDTO {
  return {
    id: str(row, 'id'),
    codigo: str(row, 'codigo'),
    nombre: str(row, 'nombre'),
    unidad: str(row, 'unidad_medida', 'unidadMedida'),
    stock_disponible: num(row, 'saldo_total', 'saldoTotal')
  };
}

/**
 * Fila de `puestos_trabajo`. `numero_puesto` es la posición en el orden del servidor
 * (por `codigo_puesto`); `asignado_estudiante` queda `null` porque el endpoint no expone
 * las matrículas del grupo; `motivo_inhabilitacion` no existe en la API.
 */
function mapSeat(row: ApiRow, index: number): PuestoTrabajoDTO {
  const codigo = str(row, 'codigo_puesto', 'codigoPuesto');
  return {
    id: str(row, 'id'),
    laboratorio_id: str(row, 'laboratorio_id', 'laboratorioId'),
    numero_puesto: index + 1,
    etiqueta: strOrNull(row, 'etiqueta') ?? codigo,
    condicion:
      str(row, 'condicion') === 'INHABILITADO' ? 'INHABILITADO' : 'HABILITADO',
    asignado_estudiante: null
  };
}

function mapAttendanceItem(item: ApiRow, fallbackCode: string, index: number): AsistenciaRegistroDTO {
  const codigo = str(item, 'codigo_estudiante', 'codigoEstudiante') || fallbackCode;
  const presente = field(item, 'presente') === true;
  const metodoRaw = str(item, 'metodo');
  const metodo: AsistenciaRegistroDTO['metodo'] =
    metodoRaw === 'QR' || metodoRaw === 'MANUAL' ? metodoRaw : 'PENDIENTE';
  return {
    id: str(item, 'id') || `${codigo || 'asistencia'}-${index}`,
    codigo_estudiante: codigo,
    nombre_estudiante: str(item, 'nombre_estudiante', 'nombreEstudiante'),
    puesto_etiqueta: str(item, 'puesto_etiqueta', 'puestoEtiqueta'),
    puesto_id: str(item, 'puesto_id', 'puestoId'),
    presente,
    metodo,
    registrado_en: strOrNull(item, 'registrado_en', 'registradoEn')
  };
}

/** `asistencias_detalle` es JSONB libre en la API (`{}` al abrir): se mapea si es lista u objeto por código. */
function mapAttendance(raw: unknown): AsistenciaRegistroDTO[] {
  if (Array.isArray(raw)) {
    return raw.filter(isRecord).map((item, i) => mapAttendanceItem(item, '', i));
  }
  if (isRecord(raw)) {
    return Object.entries(raw)
      .filter((entry): entry is [string, ApiRow] => isRecord(entry[1]))
      .map(([code, item], i) => mapAttendanceItem(item, code, i));
  }
  return [];
}

/**
 * Fila de `sesiones_practica`. `qr_token` queda vacío (la API no emite QR: PD-R05).
 * `hash_bitacora` es el SHA-256 calculado por el servidor al cerrar.
 */
function mapSession(row: ApiRow): SesionPracticaDTO {
  const id = str(row, 'id');
  const version = Number(field(row, 'version'));
  if (id && Number.isInteger(version)) sessionVersions.set(id, version);
  return {
    id,
    grupo_id: str(row, 'grupo_id', 'grupoId'),
    laboratorio_id: str(row, 'laboratorio_id', 'laboratorioId'),
    tema_practica: str(row, 'tema_practica', 'temaPractica'),
    guia_practica_codigo: str(row, 'guia_practica_codigo', 'guiaPracticaCodigo'),
    estado: str(row, 'estado') === 'CERRADA' ? 'CERRADA' : 'ABIERTA',
    qr_token: '',
    abierta_en: str(row, 'abierta_en', 'abiertaEn'),
    cerrada_en: strOrNull(row, 'cerrada_en', 'cerradaEn'),
    hash_bitacora: strOrNull(row, 'hash_bitacora', 'hashBitacora'),
    incidencias_observadas: str(row, 'incidencias_observadas', 'incidenciasObservadas'),
    asistencias_detalle: mapAttendance(field(row, 'asistencias_detalle', 'asistenciasDetalle'))
  };
}

function rows(data: unknown): ApiRow[] {
  if (Array.isArray(data)) return data.filter(isRecord);
  if (isRecord(data) && Array.isArray(data.items)) return data.items.filter(isRecord);
  return [];
}

const ROLES_CATALOGO_ACADEMICO: readonly SessionRole[] = [
  'ADMIN',
  'RESPONSABLE_FACULTAD',
  'RESPONSABLE_LAB'
];

// ---------------------------------------------------------------------------
// Implementación
// ---------------------------------------------------------------------------

export const academicAdapter: AcademicAdapter = {
  /**
   * `GET /laboratorios` + `GET /academico/grupos` + `GET /materiales/insumos` en paralelo.
   * Con rol TECNICO no se piden grupos ni insumos (la API los niega a ese rol): se devuelven `[]`.
   * Se excluyen depósitos (`tipoAmbiente = DEPOSITO`) y laboratorios inactivos.
   * Campos vacíos: `facultad`, `escuela` (la API solo trae `escuelaId`); `tipo` es `null`
   * si `tipoLaboratorio` no es uno de COMPUTO/QUIMICA/BIOLOGIA/FISICA.
   */
  async getPracticasBootstrap() {
    return call(async () => {
      const canReadCatalog = ROLES_CATALOGO_ACADEMICO.includes(currentRole());
      const [labsData, gruposData, insumosData] = await Promise.all([
        getData<unknown>('/laboratorios'),
        canReadCatalog ? getData<unknown>('/academico/grupos') : Promise.resolve([]),
        canReadCatalog ? getData<unknown>('/materiales/insumos') : Promise.resolve([])
      ]);
      const labs = rows(labsData)
        .filter(
          (l) =>
            field(l, 'tipo_ambiente', 'tipoAmbiente') !== 'DEPOSITO' &&
            field(l, 'esta_activo', 'estaActivo') !== false
        )
        .map(mapLab);
      const insumos = rows(insumosData).map(mapInsumo);
      insumos.forEach((i) => insumosCache.set(i.id, i));
      return { labs, grupos: rows(gruposData).map(mapGrupo), insumos };
    });
  },

  /**
   * `GET /academico/laboratorios/{id}/puestos` + `GET /academico/sesiones?laboratorioId=`.
   * Sesión: la ABIERTA del grupo; si no hay, la más reciente del grupo; si no, `null`.
   * `dispatches` queda `[]`: el contrato de R34 no incluye listado de despachos por sesión.
   * Con rol TECNICO no se piden sesiones (la API se las niega): `session = null`.
   */
  async getSeatsAndSession(labId, grupoId) {
    return call(async () => {
      const lab = encodeURIComponent(labId);
      const canReadSessions = ROLES_CATALOGO_ACADEMICO.includes(currentRole());
      const [seatsData, sessionsData] = await Promise.all([
        getData<unknown>(`/academico/laboratorios/${lab}/puestos`),
        canReadSessions
          ? getData<unknown>(`/academico/sesiones${toQuery({ laboratorioId: labId })}`)
          : Promise.resolve([])
      ]);
      const seats = rows(seatsData).map(mapSeat);
      seats.forEach((s) => seatsCache.set(s.id, s));
      const groupSessions = rows(sessionsData).filter(
        (s) => str(s, 'grupo_id', 'grupoId') === grupoId
      );
      const chosen =
        groupSessions.find((s) => str(s, 'estado') === 'ABIERTA') ?? groupSessions[0] ?? null;
      return {
        seats,
        session: chosen ? mapSession(chosen) : null,
        dispatches: []
      };
    });
  },

  /**
   * `POST /academico/grupos/{id}/matriculas` con `Idempotency-Key`.
   * Devuelve el puesto (desde los puestos ya leídos del servidor) con la matrícula creada.
   */
  async assignSeat({ grupoId, puestoId, codigoEstudiante, nombreEstudiante }) {
    return call(async () => {
      const res = await apiFetch<ApiRow>(
        `/academico/grupos/${encodeURIComponent(grupoId)}/matriculas`,
        {
          method: 'POST',
          idempotencyKey: newIdempotencyKey(),
          body: JSON.stringify({
            puestoId,
            codigoEstudiante: codigoEstudiante.trim(),
            nombreEstudiante: nombreEstudiante.trim()
          })
        }
      );
      const m = isRecord(res.data) ? res.data : {};
      const seat = seatsCache.get(puestoId);
      const assigned: PuestoTrabajoDTO = {
        id: puestoId,
        laboratorio_id: seat?.laboratorio_id ?? '',
        numero_puesto: seat?.numero_puesto ?? 0,
        etiqueta: seat?.etiqueta ?? '',
        condicion: seat?.condicion ?? 'HABILITADO',
        asignado_estudiante: {
          codigo_estudiante: str(m, 'codigo_estudiante', 'codigoEstudiante'),
          nombre_estudiante: str(m, 'nombre_estudiante', 'nombreEstudiante'),
          asignado_en: str(m, 'asignado_en', 'asignadoEn')
        }
      };
      seatsCache.set(puestoId, assigned);
      return assigned;
    });
  },

  /** `POST /academico/sesiones/abrir` con `Idempotency-Key`. `laboratorioId` lo deriva el servidor del grupo. */
  async openSession({ grupoId, temaPractica, guiaPracticaCodigo }) {
    return call(async () => {
      const guia = guiaPracticaCodigo.trim();
      const res = await apiFetch<ApiRow>('/academico/sesiones/abrir', {
        method: 'POST',
        idempotencyKey: newIdempotencyKey(),
        body: JSON.stringify({
          grupoId,
          temaPractica: temaPractica.trim(),
          ...(guia ? { guiaPracticaCodigo: guia } : {})
        })
      });
      return mapSession(isRecord(res.data) ? res.data : {});
    });
  },

  /** Sin endpoint aprobado (PD-R05): la API no emite ni rota tokens QR de sesión. */
  async regenerateQr() {
    throw deferredError('RF-055', 'PENDIENTE_ESPECIFICACION', 'La regeneración del QR de sesión');
  },

  /** Sin endpoint aprobado (PD-R05): no existe `POST` de asistencia individual en la API. */
  async markAttendance() {
    throw deferredError('RF-055', 'PENDIENTE_ESPECIFICACION', 'El registro de asistencia');
  },

  /**
   * `POST /academico/sesiones/cerrar` con `If-Match` (versión leída del servidor, si se conoce).
   * El `hash_bitacora` lo calcula y devuelve el servidor (SHA-256); no se calcula en cliente.
   */
  async closeSession({ sessionId, incidenciasObservadas }) {
    return call(async () => {
      const incidencias = incidenciasObservadas.trim();
      const res = await apiFetch<ApiRow>('/academico/sesiones/cerrar', {
        method: 'POST',
        ifMatch: sessionVersions.get(sessionId) ?? null,
        body: JSON.stringify({
          sesionId: sessionId,
          ...(incidencias ? { incidenciasObservadas: incidencias } : {})
        })
      });
      return mapSession(isRecord(res.data) ? res.data : {});
    });
  },

  /**
   * `POST /academico/sesiones/{id}/despacho-insumos` con `Idempotency-Key` (salida PEPS en Kardex).
   * `observacion` viaja como `motivo`. `updatedStock` es el `saldoTotal` releído de
   * `GET /materiales/insumos`; si esa relectura falla, se deriva del saldo leído en la carga
   * inicial menos lo despachado. `despachado_por` queda vacío (la API devuelve solo `usuario_id`).
   */
  async dispatchSupply({ sessionId, insumoId, cantidad, observacion }) {
    return call(async () => {
      const motivo = observacion.trim();
      const res = await apiFetch<ApiRow>(
        `/academico/sesiones/${encodeURIComponent(sessionId)}/despacho-insumos`,
        {
          method: 'POST',
          idempotencyKey: newIdempotencyKey(),
          body: JSON.stringify({ insumoId, cantidad, ...(motivo ? { motivo } : {}) })
        }
      );
      const mov = isRecord(res.data) ? res.data : {};
      const cached = insumosCache.get(insumoId);

      let updatedStock = Math.max(0, (cached?.stock_disponible ?? 0) - cantidad);
      try {
        const fresh = rows(await getData<unknown>('/materiales/insumos'))
          .map(mapInsumo)
          .find((i) => i.id === insumoId);
        if (fresh) {
          updatedStock = fresh.stock_disponible;
          insumosCache.set(fresh.id, fresh);
        }
      } catch (err) {
        if (isAbortError(err)) throw err;
      }
      if (cached) insumosCache.set(insumoId, { ...cached, stock_disponible: updatedStock });

      const dispatch: DespachoInsumoDTO = {
        id: str(mov, 'id'),
        sesion_id: str(mov, 'referencia_sesion_id', 'referenciaSesionId') || sessionId,
        insumo_id: insumoId,
        insumo_nombre: cached?.nombre ?? '',
        unidad: cached?.unidad ?? '',
        cantidad,
        observacion: str(mov, 'motivo') || motivo,
        despachado_en: str(mov, 'registrado_en', 'registradoEn'),
        despachado_por: ''
      };
      return { dispatch, updatedStock };
    });
  },

  // --- R35 /reservas (RF-062, RF-063 → R2; RF-076 → R3) ---------------------
  async getReservas() {
    return call(async () => {
      const [labsData, reservasData] = await Promise.all([
        getData<unknown>('/laboratorios'),
        getData<unknown>('/academico/reservas')
      ]);
      const labs = rows(labsData).map(mapLab);
      const labsById = new Map(labs.map((l) => [l.id, l]));
      const reservas: ReservaExtraordinariaDTO[] = rows(reservasData).map((r) => {
        const labId = str(r, 'laboratorio_id', 'laboratorioId');
        const lab = labsById.get(labId);
        const estRaw = str(r, 'estado').toUpperCase();
        const estado: ReservaEstado =
          estRaw === 'CONFIRMADA' || estRaw === 'APROBADA'
            ? 'APROBADA'
            : estRaw === 'RECHAZADA' || estRaw === 'CANCELADA'
              ? 'RECHAZADA'
              : 'PENDIENTE';
        return {
          id: str(r, 'id'),
          laboratorio_id: labId,
          laboratorio_codigo: lab?.codigo ?? '',
          laboratorio_nombre: lab?.nombre ?? '',
          facultad: lab?.facultad ?? '',
          solicitante_nombre: str(r, 'solicitante_id', 'solicitanteId'),
          escuela: lab?.escuela ?? '',
          motivo: str(r, 'motivo'),
          fecha_inicio: str(r, 'fecha_inicio', 'fechaInicio'),
          fecha_fin: str(r, 'fecha_fin', 'fechaFin'),
          aforo_requerido: 1,
          capacidad_sala: lab?.capacidad_sala ?? 0,
          estado,
          readiness_porcentaje: 100,
          auditada_en: null
        };
      });
      return { labs, reservas };
    });
  },
  async createReserva(payload) {
    return call(async () => {
      const res = await apiFetch<ApiRow>('/academico/reservas', {
        method: 'POST',
        body: JSON.stringify({
          laboratorioId: payload.laboratorioId,
          tipoReserva: 'DOCENCIA',
          fechaInicio: payload.fechaInicio,
          fechaFin: payload.fechaFin,
          motivo: payload.motivo
        })
      });
      const r = isRecord(res.data) ? res.data : {};
      return {
        id: str(r, 'id'),
        laboratorio_id: str(r, 'laboratorio_id', 'laboratorioId') || payload.laboratorioId,
        laboratorio_codigo: '',
        laboratorio_nombre: '',
        facultad: '',
        solicitante_nombre: payload.solicitanteNombre,
        escuela: payload.escuela,
        motivo: str(r, 'motivo') || payload.motivo,
        fecha_inicio: str(r, 'fecha_inicio', 'fechaInicio') || payload.fechaInicio,
        fecha_fin: str(r, 'fecha_fin', 'fechaFin') || payload.fechaFin,
        aforo_requerido: payload.aforoRequerido,
        capacidad_sala: payload.aforoRequerido,
        estado: 'APROBADA',
        readiness_porcentaje: 100,
        auditada_en: null
      };
    });
  },
  async updateReservaEstado() {
    throw deferredError('RF-062', 'PENDIENTE_ESPECIFICACION', 'La aprobación o rechazo de reservas');
  },
  async getReadinessAudit(referenciaId) {
    return call(async () => {
      const res = await apiFetch<ApiRow>(`/academico/sesiones/${encodeURIComponent(referenciaId)}/preparacion`);
      const d = isRecord(res.data) ? res.data : {};
      const total = num(d, 'total_activos', 'totalActivos');
      const operativos = num(d, 'activos_operativos', 'activosOperativos');
      const apto = field(d, 'apto_para_practica', 'aptoParaPractica') !== false;
      const pct = total > 0 ? Math.round((operativos / total) * 100) : 100;
      return {
        referencia_id: str(d, 'sesion_id', 'sesionId') || referenciaId,
        laboratorio_codigo: '',
        laboratorio_nombre: '',
        puestos_habilitados: operativos,
        puestos_totales: total,
        activos_operativos: operativos,
        activos_totales: total,
        porcentaje_operatividad: pct,
        apto,
        auditado_en: str(d, 'auditado_en', 'auditadoEn') || new Date().toISOString(),
        checklist: [
          {
            id: 'chk-activos',
            criterio: 'Activos operativos disponibles en laboratorio',
            cumple: apto,
            detalle: `${operativos}/${total} activos operativos`
          }
        ]
      };
    });
  },
  async runReadinessAudit(referenciaId) {
    return call(async () => {
      const res = await apiFetch<ApiRow>(
        `/academico/sesiones/${encodeURIComponent(referenciaId)}/auditar-preparacion`,
        { method: 'POST', body: JSON.stringify({}) }
      );
      const d = isRecord(res.data) ? res.data : {};
      const total = num(d, 'total_activos', 'totalActivos');
      const operativos = num(d, 'activos_operativos', 'activosOperativos');
      const apto = field(d, 'apto_para_practica', 'aptoParaPractica') !== false;
      const pct = total > 0 ? Math.round((operativos / total) * 100) : 100;
      return {
        referencia_id: str(d, 'sesion_id', 'sesionId') || referenciaId,
        laboratorio_codigo: '',
        laboratorio_nombre: '',
        puestos_habilitados: operativos,
        puestos_totales: total,
        activos_operativos: operativos,
        activos_totales: total,
        porcentaje_operatividad: pct,
        apto,
        auditado_en: str(d, 'auditado_en', 'auditadoEn') || new Date().toISOString(),
        checklist: [
          {
            id: 'chk-activos',
            criterio: 'Activos operativos disponibles en laboratorio',
            cumple: apto,
            detalle: `${operativos}/${total} activos operativos`
          }
        ]
      };
    });
  },
  async searchContingencyAlternatives(payload) {
    return call(async () => {
      const res = await apiFetch<unknown>('/academico/contingencias/buscar-alternativas', {
        method: 'POST',
        body: JSON.stringify({ capacidadMinima: payload.aforoMinimo })
      });
      return rows(res.data).map((l) => ({
        laboratorio_id: str(l, 'id'),
        codigo: str(l, 'codigo_sala', 'codigoSala'),
        nombre: str(l, 'nombre_lab', 'nombreLab'),
        facultad: payload.facultad ?? '',
        capacidad_sala: num(l, 'capacidad_puestos', 'capacidadPuestos'),
        puestos_habilitados: num(l, 'capacidad_puestos', 'capacidadPuestos'),
        coincidencia_equipamiento: 100,
        disponible_en_franja: true
      }));
    });
  },

  // --- R36 /open-lab (RF-083) -------------------------------------------------
  async getOpenLabAvailability() {
    return call(async () => {
      const [labsData, availData] = await Promise.all([
        getData<unknown>('/laboratorios'),
        getData<ApiRow>('/estudiantes/open-lab/disponibilidad')
      ]);
      const puestos = rows(isRecord(availData) ? availData.puestosDisponibles ?? availData : availData);
      const countByLab = new Map<string, number>();
      for (const p of puestos) {
        const labId = str(p, 'laboratorio_id', 'laboratorioId');
        if (labId) countByLab.set(labId, (countByLab.get(labId) ?? 0) + 1);
      }
      const labs: OpenLabAvailabilityDTO[] = rows(labsData).map((l) => {
        const id = str(l, 'id');
        const cap = num(l, 'capacidad_puestos', 'capacidadPuestos');
        const libres = countByLab.get(id) ?? cap;
        return {
          laboratorio_id: id,
          codigo: str(l, 'codigo_sala', 'codigoSala'),
          nombre: str(l, 'nombre_lab', 'nombreLab'),
          pabellon: str(l, 'pabellon'),
          horario_open_lab: '08:00 - 20:00',
          puestos_totales: cap,
          puestos_habilitados: cap,
          puestos_ocupados: Math.max(0, cap - libres),
          puestos_libres: libres,
          estado_sala: libres > 0 ? 'DISPONIBLE' : 'LLENO'
        };
      });
      return { labs, activeTurn: null };
    });
  },
  async reserveOpenLabTurn(payload) {
    return call(async () => {
      const startMs = new Date(payload.fechaInicio).getTime();
      const fechaFin = Number.isFinite(startMs)
        ? new Date(startMs + payload.duracionHoras * 3_600_000).toISOString()
        : payload.fechaInicio;
      const res = await apiFetch<ApiRow>('/estudiantes/open-lab/reservar', {
        method: 'POST',
        body: JSON.stringify({
          laboratorioId: payload.laboratorioId,
          fechaInicio: payload.fechaInicio,
          fechaFin,
          motivo: `Open Lab ${payload.codigoEstudiante}`
        })
      });
      const r = isRecord(res.data) ? res.data : {};
      const turn: OpenLabTurnDTO = {
        id: str(r, 'id'),
        laboratorio_id: payload.laboratorioId,
        laboratorio_codigo: '',
        laboratorio_nombre: '',
        codigo_estudiante: payload.codigoEstudiante,
        nombre_estudiante: payload.nombreEstudiante,
        fecha_inicio: str(r, 'fecha_inicio', 'fechaInicio') || payload.fechaInicio,
        duracion_horas: payload.duracionHoras,
        puesto_asignado: str(r, 'puesto_id', 'puestoId') || 'LIBRE',
        estado: 'ACTIVO'
      };
      const updatedLab: OpenLabAvailabilityDTO = {
        laboratorio_id: payload.laboratorioId,
        codigo: '',
        nombre: '',
        pabellon: '',
        horario_open_lab: '08:00 - 20:00',
        puestos_totales: 1,
        puestos_habilitados: 1,
        puestos_ocupados: 1,
        puestos_libres: 0,
        estado_sala: 'DISPONIBLE'
      };
      return { turn, updatedLab };
    });
  },

  // --- R37 /bitacora-investigacion (RF-085) -----------------------------------
  async getResearchLog() {
    return call(async () => {
      const [assetsData, runsData] = await Promise.all([
        getData<unknown>('/activos?page=1&pageSize=50'),
        getData<unknown>('/investigacion/corridas-experimentales')
      ]);
      const assets = rows(assetsData);
      const assetsById = new Map(assets.map((a) => [str(a, 'id'), a]));
      const equipments: HighEndEquipmentDTO[] = assets.map((a) => ({
        id: str(a, 'id'),
        codigo_patrimonial: str(a, 'codigo_patrimonial_sbn', 'codigoPatrimonialSbn') || str(a, 'codigo_institucional', 'codigoInstitucional'),
        nombre: `${str(a, 'marca')} ${str(a, 'modelo')}`.trim() || str(a, 'categoria'),
        marca_modelo: `${str(a, 'marca')} ${str(a, 'modelo')}`.trim(),
        laboratorio_codigo: str(a, 'laboratorio_id', 'laboratorioId'),
        laboratorio_nombre: '',
        horas_acumuladas: 0,
        proxima_calibracion: '',
        estado_calibracion: 'VIGENTE'
      }));
      const runs: ResearchRunDTO[] = rows(runsData).map((r) => {
        const activoId = str(r, 'activo_id', 'activoId');
        const asset = assetsById.get(activoId);
        const params = isRecord(r.parametros_corrida) ? r.parametros_corrida : {};
        return {
          id: str(r, 'id'),
          activo_id: activoId,
          activo_codigo: asset ? str(asset, 'codigo_institucional', 'codigoInstitucional') : '',
          activo_nombre: asset ? `${str(asset, 'marca')} ${str(asset, 'modelo')}`.trim() : '',
          codigo_proyecto_vri: str(r, 'proyecto_codigo', 'proyectoCodigo'),
          investigador_principal: str(r, 'investigador_nombre', 'investigadorNombre'),
          fecha_corrida: str(params, 'fechaCorrida') || str(r, 'ejecutado_en', 'ejecutadoEn').slice(0, 10),
          horas_uso: Math.max(0.1, Number((num(r, 'duracion_minutos', 'duracionMinutos') / 60).toFixed(2))),
          temperatura_c: num(params, 'temperaturaC'),
          humedad_relativa: num(params, 'humedadRelativa'),
          calibracion_verificada: field(params, 'calibracionVerificada') !== false,
          observaciones: str(params, 'observaciones'),
          registrado_en: str(r, 'ejecutado_en', 'ejecutadoEn')
        };
      });
      return { equipments, runs };
    });
  },
  async registerResearchRun(payload) {
    return call(async () => {
      const assetRes = await apiFetch<ApiRow>(`/activos/${encodeURIComponent(payload.activoId)}`);
      const asset = isRecord(assetRes.data) ? assetRes.data : {};
      const laboratorioId = str(asset, 'laboratorio_id', 'laboratorioId');
      const res = await apiFetch<ApiRow>('/investigacion/corridas-experimentales', {
        method: 'POST',
        body: JSON.stringify({
          laboratorioId,
          activoId: payload.activoId,
          investigadorNombre: payload.investigadorPrincipal,
          proyectoCodigo: payload.codigoProyectoVri,
          parametrosCorrida: {
            fechaCorrida: payload.fechaCorrida,
            temperaturaC: payload.temperaturaC,
            humedadRelativa: payload.humedadRelativa,
            calibracionVerificada: payload.calibracionVerificada,
            observaciones: payload.observaciones
          },
          duracionMinutos: Math.max(1, Math.round(payload.horasUso * 60))
        })
      });
      const r = isRecord(res.data) ? res.data : {};
      const run: ResearchRunDTO = {
        id: str(r, 'id'),
        activo_id: payload.activoId,
        activo_codigo: str(asset, 'codigo_institucional', 'codigoInstitucional'),
        activo_nombre: `${str(asset, 'marca')} ${str(asset, 'modelo')}`.trim(),
        codigo_proyecto_vri: payload.codigoProyectoVri,
        investigador_principal: payload.investigadorPrincipal,
        fecha_corrida: payload.fechaCorrida,
        horas_uso: payload.horasUso,
        temperatura_c: payload.temperaturaC,
        humedad_relativa: payload.humedadRelativa,
        calibracion_verificada: payload.calibracionVerificada,
        observaciones: payload.observaciones,
        registrado_en: str(r, 'ejecutado_en', 'ejecutadoEn') || new Date().toISOString()
      };
      const updatedEquipment: HighEndEquipmentDTO = {
        id: payload.activoId,
        codigo_patrimonial: run.activo_codigo,
        nombre: run.activo_nombre,
        marca_modelo: run.activo_nombre,
        laboratorio_codigo: laboratorioId,
        laboratorio_nombre: '',
        horas_acumuladas: payload.horasUso,
        proxima_calibracion: '',
        estado_calibracion: 'VIGENTE'
      };
      return { run, updatedEquipment };
    });
  }
};
