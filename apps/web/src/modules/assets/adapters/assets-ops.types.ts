/**
 * Tipos de los adaptadores de operación patrimonial de M2:
 *   - SCR-012 `/activos/conciliacion` (RF-069 MVP, RF-049 R2).
 *   - SCR-013 `/activos/movimientos`  (RF-042 R2, RF-043 R2, RF-048 R3).
 *
 * Nombres en snake_case alineados con `database/migrations/003_activos.sql`
 * (`conciliaciones_patrimoniales`, `activos`) y con los estados canónicos de
 * `docs/requirements/modelos-estado.md` §1 y §3. No se inventan estados:
 * `RESERVADO` y cualquier sinónimo quedan fuera.
 */

/* ------------------------------ Ejes del activo (§1) ------------------------------ */

export type CondicionTecnicaOps = 'OPERATIVO' | 'EN_FALLA' | 'EN_MANTENIMIENTO';
export type DisponibilidadOps = 'DISPONIBLE' | 'PRESTADO' | 'EN_TRASLADO';
export type SituacionPatrimonialOps = 'ACTIVO' | 'BAJA_EN_TRAMITE' | 'DE_BAJA';

/** Referencia mínima a un laboratorio (`laboratorios` + facultad vía escuela). */
export interface LaboratorioRefDTO {
  id: string;
  codigo_sala: string;
  nombre_lab: string;
  facultad: string;
}

/** Resumen de `activos` usado por ambas pantallas. */
export interface ActivoOpsDTO {
  id: string;
  codigo_institucional: string;
  /** CHAR(12), solo dígitos (RN-PAT-01). Puede faltar en bienes antiguos. */
  codigo_patrimonial_sbn: string | null;
  descripcion: string;
  marca: string;
  modelo: string;
  laboratorio_id: string;
  condicion_tecnica: CondicionTecnicaOps;
  disponibilidad: DisponibilidadOps;
  situacion_patrimonial: SituacionPatrimonialOps;
  version: number;
}

export interface PageDTO<T> {
  items: T[];
  total: number;
  /** Desplazamiento (0-based) devuelto por el servidor. */
  first: number;
  rows: number;
}

/* ===================================================================== */
/*  SCR-012 · Conciliación patrimonial MEF (RF-069, RF-049)              */
/* ===================================================================== */

/** `conciliaciones_patrimoniales.estado`. */
export type EstadoActa = 'BORRADOR' | 'SUSCRITA';

/** Resultado del cruce físico vs. contable por bien. */
export type TipoDiscrepancia = 'CONCILIADO' | 'FALTANTE' | 'SOBRANTE' | 'DESUBICADO';
export type FiltroDiscrepancia = 'TODOS' | TipoDiscrepancia;

/** Ámbito: `laboratorio_id = null` significa conciliación institucional. */
export interface AmbitoConciliacion {
  ejercicio_fiscal: number;
  laboratorio_id: string | null;
}

/** Contenido de `conciliaciones_patrimoniales.resultado` (JSONB). */
export interface ResultadoConciliacionJSON {
  total_registrados: number;
  verificados: number;
  faltantes: number;
  sobrantes: number;
  desubicados: number;
  pendientes_regularizar: number;
}

export interface ConciliacionDTO extends AmbitoConciliacion {
  /** null mientras no existe fila (aún sin conteo cargado). */
  id: string | null;
  estado: EstadoActa;
  resultado: ResultadoConciliacionJSON;
  /** SHA-256 hex (CHAR(64)); solo cuando `estado = 'SUSCRITA'`. */
  hash_acta: string | null;
  creado_por_id: string | null;
  creado_en: string | null;
  suscrita_en: string | null;
  /** RF-049 (R2): existe conteo físico vinculado al ámbito. */
  tiene_conteo: boolean;
  conteo_archivo: string | null;
  conteo_cargado_en: string | null;
}

export interface DiscrepanciaDTO {
  id: string;
  /** null en SOBRANTE: bien hallado sin registro contable. */
  activo_id: string | null;
  codigo_institucional: string;
  codigo_patrimonial_sbn: string | null;
  descripcion: string;
  marca: string;
  modelo: string;
  laboratorio_esperado: LaboratorioRefDTO | null;
  laboratorio_hallado: LaboratorioRefDTO | null;
  tipo: TipoDiscrepancia;
  regularizada: boolean;
  observacion_regularizacion: string | null;
  regularizada_en: string | null;
}

export interface DiscrepanciasQuery extends AmbitoConciliacion {
  tipo: FiltroDiscrepancia;
  first: number;
  rows: number;
}

export interface ImportarConteoInput extends AmbitoConciliacion {
  archivo: File;
  /** Avance 0–100 del procesamiento (ProgressBar con aria-valuenow). */
  onProgress?: (percent: number) => void;
}

export interface ImportarConteoResult {
  conciliacion: ConciliacionDTO;
  filas_procesadas: number;
}

export type FormatoExportacion = 'PDF' | 'XLSX';

export interface ArchivoGeneradoDTO {
  blob: Blob;
  nombre_archivo: string;
}

/* ===================================================================== */
/*  SCR-013 · Traslados, bajas y préstamos (RF-042, RF-043, RF-048)      */
/* ===================================================================== */

export type TipoMovimiento = 'TRASLADO' | 'BAJA' | 'PRESTAMO';

/** Estados canónicos de la solicitud de traslado (modelos-estado.md §3). */
export type EstadoTraslado =
  | 'PENDIENTE_APROBACION'
  | 'PENDIENTE_RECEPCION'
  | 'APLICADO'
  | 'RECHAZADO'
  | 'CANCELADO';

export interface TrasladoDTO {
  id: string;
  codigo_solicitud: string;
  activo: ActivoOpsDTO;
  laboratorio_origen: LaboratorioRefDTO;
  laboratorio_destino: LaboratorioRefDTO;
  /** INV-TRA-01: facultades distintas ⇒ nace en PENDIENTE_APROBACION. */
  inter_facultad: boolean;
  estado: EstadoTraslado;
  motivo: string;
  solicitado_por: string;
  solicitado_en: string;
  /** INV-TRA-02: número del documento que sustenta la aprobación. */
  documento_sustento: string | null;
  aprobado_por: string | null;
  aprobado_en: string | null;
  recibido_en: string | null;
  cancelado_en: string | null;
  observacion: string | null;
  adjunto_nombre: string | null;
}

/**
 * Etapa del expediente de baja (RF-043). No es un estado nuevo: se deriva de
 * `situacion_patrimonial` y de la existencia del dictamen técnico.
 *   SOLICITUD    → BAJA_EN_TRAMITE sin dictamen
 *   DICTAMEN     → BAJA_EN_TRAMITE con dictamen técnico emitido
 *   AUTORIZACION → DE_BAJA (terminal) · o ACTIVO si fue desistida
 */
export type EtapaBaja = 'SOLICITUD' | 'DICTAMEN' | 'AUTORIZACION';

export interface DictamenTecnicoDTO {
  numero_informe: string;
  texto: string;
  emitido_por: string;
  emitido_en: string;
}

export interface ExpedienteBajaDTO {
  id: string;
  codigo_expediente: string;
  activo: ActivoOpsDTO;
  laboratorio: LaboratorioRefDTO;
  situacion_patrimonial: SituacionPatrimonialOps;
  motivo: string;
  solicitado_por: string;
  solicitado_en: string;
  dictamen: DictamenTecnicoDTO | null;
  numero_resolucion: string | null;
  autorizado_por: string | null;
  autorizado_en: string | null;
  adjunto_nombre: string | null;
}

/** Préstamo externo (RF-048, R3 diferido por P-09). Estado = disponibilidad del activo. */
export interface PrestamoDTO {
  id: string;
  codigo_prestamo: string;
  activo: ActivoOpsDTO;
  laboratorio: LaboratorioRefDTO;
  prestatario: string;
  motivo: string;
  prestado_en: string;
  devolucion_prevista: string;
  devuelto_en: string | null;
  devuelto_con_danos: boolean | null;
}

export type FiltroEstadoPrestamo = 'TODOS' | 'VIGENTE' | 'DEVUELTO';

export interface MovimientosQuery<TEstado extends string> {
  texto: string;
  estado: TEstado | 'TODOS';
  first: number;
  rows: number;
}

export type TrasladosQuery = MovimientosQuery<EstadoTraslado>;
export type BajasQuery = MovimientosQuery<SituacionPatrimonialOps>;
export type PrestamosQuery = MovimientosQuery<'VIGENTE' | 'DEVUELTO'>;

export interface RegistrarMovimientoInput {
  tipo: TipoMovimiento;
  activo_id: string;
  motivo: string;
  /** TRASLADO */
  laboratorio_destino_id?: string;
  /** PRESTAMO */
  prestatario?: string;
  devolucion_prevista?: string;
  /** PDF de sustento ≤ 10 MB. */
  adjunto?: File | null;
}

export type RegistrarMovimientoResult =
  | { tipo: 'TRASLADO'; traslado: TrasladoDTO }
  | { tipo: 'BAJA'; baja: ExpedienteBajaDTO }
  | { tipo: 'PRESTAMO'; prestamo: PrestamoDTO };

export interface AprobarTrasladoInput {
  documento_sustento: string;
  observacion?: string;
}

export interface RecibirTrasladoInput {
  observacion?: string;
}

export interface CancelarTrasladoInput {
  motivo: string;
}

export interface DictamenInput {
  numero_informe: string;
  texto: string;
}

export interface AutorizarBajaInput {
  numero_resolucion: string;
}

export interface DevolucionInput {
  con_danos: boolean;
  observacion?: string;
}

/** Contexto de alcance de la sesión simulada (en REAL_API sale del JWT). */
export interface AlcanceSesionDTO {
  /** Laboratorio del que la sesión RESPONSABLE_LAB es responsable; null para otros roles. */
  laboratorio_id: string | null;
}
