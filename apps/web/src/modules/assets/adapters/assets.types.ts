/**
 * DTOs tipados de M2 (assets) — contrato que consumen las pantallas SCR-007..011.
 * Nombres en snake_case alineados a database/migrations/003_activos.sql y a
 * docs/arquitectura/routes-map.json. Estados: docs/requirements/modelos-estado.md §1.
 */
import type {
  AssetAvailability,
  AssetPatrimonialStatus,
  AssetTechnicalCondition
} from '@sgl-unsch/contracts';

/** Eje `condicion_tecnica` (MVP: sin DESCONOCIDO). */
export type CondicionTecnica = Exclude<`${AssetTechnicalCondition}`, 'DESCONOCIDO'>;
export type Disponibilidad = `${AssetAvailability}`;
export type SituacionPatrimonial = `${AssetPatrimonialStatus}`;
export type EjeEstado = 'condicion_tecnica' | 'disponibilidad' | 'situacion_patrimonial';

export type RolInterno = 'ADMIN' | 'RESPONSABLE_FACULTAD' | 'RESPONSABLE_LAB' | 'TECNICO';
export type TipoLaboratorio = 'COMPUTO' | 'BIOMEDICO' | 'QUIMICA' | 'FISICA' | 'CIVIL';

export interface SesionContextoDTO {
  rol: RolInterno;
  nombre: string;
  /** Laboratorios del ámbito RBAC (vacío = todos para ADMIN). */
  laboratorios_ambito: string[];
}

export interface CategoriaDTO {
  codigo: string;
  nombre: string;
  requiere_serie: boolean;
}

export interface LaboratorioDTO {
  id: string;
  codigo_sala: string;
  nombre_lab: string;
  pabellon: string;
  piso: number;
  tipo_laboratorio: TipoLaboratorio;
}

export interface PuestoDTO {
  id: string;
  laboratorio_id: string;
  codigo_puesto: string;
}

export interface AtributoEsquemaDTO {
  clave: string;
  etiqueta: string;
  tipo: 'texto' | 'numero' | 'opcion';
  requerido: boolean;
  unidad?: string;
  opciones?: string[];
  patron?: string;
  mensaje_patron?: string;
  minimo?: number;
  maximo?: number;
  /** Atributo sensible (IP/MAC): nunca se expone en la ficha pública. */
  sensible?: boolean;
}

export interface EsquemaAtributosDTO {
  id: string;
  tipo_laboratorio: TipoLaboratorio;
  version_esquema: number;
  atributos: AtributoEsquemaDTO[];
}

export type EspecificacionesTecnicas = Record<string, string | number | null>;

export interface ActivoResumenDTO {
  id: string;
  codigo_institucional: string;
  codigo_patrimonial_sbn: string | null;
  categoria: string;
  categoria_nombre: string;
  marca: string;
  modelo: string;
  numero_serie: string | null;
  condicion_tecnica: CondicionTecnica;
  disponibilidad: Disponibilidad;
  situacion_patrimonial: SituacionPatrimonial;
  laboratorio_id: string;
  nombre_lab: string;
  codigo_sala: string;
  puesto_id: string | null;
  codigo_puesto: string | null;
  actualizado_en: string;
}

export interface ActivoDetalleDTO extends ActivoResumenDTO {
  fecha_adquisicion: string | null;
  pabellon: string;
  posicion_fisica: string | null;
  responsable_custodio_nombre: string;
  tipo_laboratorio: TipoLaboratorio;
  esquema_atributos_id: string;
  esquema_version: number;
  especificaciones_tecnicas: EspecificacionesTecnicas;
  /** Solo visible para ADMIN / RESPONSABLE_LAB. */
  notas_internas: string | null;
  token_publico_qr: string;
  /** Concurrencia optimista (RF-039): se envía como `If-Match`. */
  version: number;
  valor_adquisicion: number | null;
  vida_util_anios: number | null;
  garantia_hasta: string | null;
}

export type OrdenActivos =
  | 'codigo_institucional'
  | '-codigo_institucional'
  | 'actualizado_en'
  | '-actualizado_en'
  | 'marca'
  | '-marca';

export interface ListarActivosParams {
  q?: string;
  laboratorio_id?: string | null;
  categorias?: string[];
  condicion_tecnica?: CondicionTecnica | null;
  disponibilidad?: Disponibilidad | null;
  situacion_patrimonial?: SituacionPatrimonial | null;
  page: number;
  limit: number;
  sort?: OrdenActivos;
}

export interface PaginaDTO<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface CrearActivoPayload {
  codigo_institucional: string;
  codigo_patrimonial_sbn: string | null;
  categoria: string;
  marca: string;
  modelo: string;
  numero_serie: string | null;
  fecha_adquisicion: string | null;
  laboratorio_id: string;
  puesto_id: string | null;
  posicion_fisica: string | null;
  esquema_atributos_id: string;
  especificaciones_tecnicas: EspecificacionesTecnicas;
  garantia_hasta: string | null;
  adjuntos: File[];
}

export interface CrearActivoResultado {
  id: string;
  codigo_institucional: string;
  token_publico_qr: string;
}

export type ActualizarActivoPayload = Partial<
  Pick<
    CrearActivoPayload,
    | 'categoria'
    | 'marca'
    | 'modelo'
    | 'numero_serie'
    | 'laboratorio_id'
    | 'puesto_id'
    | 'posicion_fisica'
    | 'especificaciones_tecnicas'
  >
>;

/** Detalle del 412: versión vigente en servidor para resolver el conflicto. */
export interface ConflictoVersionDetalle {
  actual: ActivoDetalleDTO;
}

export interface CambioEstadoPayload {
  eje: EjeEstado;
  valor: string;
  motivo: string;
}

export interface QrEtiquetaDTO {
  token_publico_qr: string;
  url_publica: string;
  /** Imagen de la etiqueta (PNG/SVG). En REAL_API la genera GET /activos/:id/qr. */
  imagen_url: string;
  codigo_institucional: string;
}

export type TipoEventoHistorial =
  | 'ALTA'
  | 'EDICION'
  | 'CAMBIO_ESTADO'
  | 'TRASLADO'
  | 'CUSTODIA';

export interface EventoHistorialDTO {
  id: string;
  tipo: TipoEventoHistorial;
  fecha: string;
  actor: string;
  descripcion: string;
  valor_previo: string | null;
  valor_nuevo: string | null;
}

export interface MantenimientoDTO {
  id: string;
  codigo_ticket: string;
  titulo_falla: string;
  tipo: 'CORRECTIVO' | 'PREVENTIVO';
  estado: 'REGISTRADA' | 'ASIGNADA' | 'EN_DIAGNOSTICO' | 'EN_ATENCION' | 'RESUELTA' | 'CERRADA' | 'CANCELADA';
  fecha: string;
  tecnico: string | null;
}

export interface DepreciacionDTO {
  valor_adquisicion: number;
  vida_util_anios: number;
  anios_transcurridos: number;
  depreciacion_anual: number;
  depreciacion_acumulada: number;
  valor_residual: number;
  /** Release 2 (RF-057/RF-064): pendiente de directiva patrimonial. */
  release: 'R2';
}

/* -------------------------- Importación (RF-041) -------------------------- */

export interface ErrorFilaDTO {
  fila: number;
  columna: string;
  mensaje: string;
}

export interface FilaPrevalidadaDTO {
  fila: number;
  codigo_institucional: string;
  categoria: string;
  marca: string;
  modelo: string;
  numero_serie: string | null;
  valida: boolean;
  errores: ErrorFilaDTO[];
}

export interface PrevalidacionLoteDTO {
  hash_lote: string;
  nombre_archivo: string;
  total_filas: number;
  filas_validas: number;
  filas: FilaPrevalidadaDTO[];
  errores: ErrorFilaDTO[];
  expira_en: string;
  laboratorio_id: string;
}

export interface ConfirmacionLoteDTO {
  hash_lote: string;
  activos_creados: number;
  ids: string[];
  pdf_qr_url: string;
  confirmado_en: string;
}
