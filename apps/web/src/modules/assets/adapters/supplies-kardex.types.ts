/**
 * @frontend-first-stub
 * DTOs (snake_case) de SCR-015 `/insumos`: Kardex de insumos PEPS (RF-078, MVP),
 * RESPEL / RAEE (RF-081, R2) y cadena de custodia de muestras (RF-086, R2).
 *
 * Fuente de verdad del esquema:
 *  - `insumos`, `insumo_lotes`, `kardex_movimientos` → database/migrations/003_activos.sql
 *    (ck_kardex_motivo, trg_kardex_append_only, idx_lotes_peps).
 *  - `hojas_seguridad_msds` → database/migrations/004_soporte_mantenimiento_sst.sql
 *  - RESPEL/RAEE y custodia: tablas dedicadas pendientes de migración R2 (posterior a 005);
 *    sus DTO reflejan las fichas RF-081 / RF-086 y se revisan al crear esa migración.
 *
 * Los NUMERIC(12,3) viajan como `number` en el stub; en REAL_API llegan como string
 * decimal y se convierten en el borde del cliente HTTP.
 */

/** Laboratorio en el ámbito del usuario (Dropdown de filtro). */
export interface LaboratorioInsumosDTO {
  id: string;
  codigo_sala: string;
  nombre_lab: string;
  /** Conteo de insumos registrados (permite elegir por defecto un laboratorio con datos). */
  total_insumos: number;
}

/** Fila de `insumo_lotes`. */
export interface InsumoLoteDTO {
  id: string;
  insumo_id: string;
  lote_codigo: string;
  /** DATE ISO `YYYY-MM-DD` o null (sin vencimiento: va al final en PEPS). */
  fecha_vencimiento: string | null;
  /** NUMERIC(12,3) >= 0 */
  saldo: number;
  version: number;
  creado_en: string;
}

/** Fila de `insumos` con sus lotes (lectura agregada para la pestaña Catálogo/Stock). */
export interface InsumoConLotesDTO {
  id: string;
  laboratorio_id: string;
  /** Mayúsculas (CHECK codigo = upper(codigo)). */
  codigo: string;
  nombre: string;
  unidad_medida: string;
  /** NUMERIC(12,3) >= 0 */
  stock_minimo: number;
  version: number;
  lotes: InsumoLoteDTO[];
}

export const TIPOS_MOVIMIENTO = ['INGRESO', 'SALIDA', 'DEVOLUCION', 'AJUSTE', 'MERMA'] as const;
export type TipoMovimientoKardex = (typeof TIPOS_MOVIMIENTO)[number];

/** Tipos que exigen `motivo` (ck_kardex_motivo). */
export const TIPOS_CON_MOTIVO: readonly TipoMovimientoKardex[] = ['AJUSTE', 'MERMA'];

/** Fila de `kardex_movimientos` (append-only) con datos de lectura unidos. */
export interface KardexMovimientoDTO {
  id: string;
  lote_id: string;
  tipo_movimiento: TipoMovimientoKardex;
  /** NUMERIC(12,3) > 0 */
  cantidad: number;
  /** NUMERIC(12,3) >= 0 */
  saldo_resultante: number;
  referencia_sesion_id: string | null;
  motivo: string | null;
  usuario_id: string;
  registrado_en: string;
  /* --- Campos de lectura (JOIN insumo_lotes / insumos / usuarios) --- */
  lote_codigo: string;
  insumo_id: string;
  insumo_codigo: string;
  insumo_nombre: string;
  unidad_medida: string;
  usuario_nombre: string;
  /** Sentido del AJUSTE (derivado de saldo anterior vs. resultante). */
  sentido_ajuste: SentidoAjuste | null;
}

export interface KardexListadoDTO {
  items: KardexMovimientoDTO[];
  /** Total de movimientos que cumplen el filtro en el servidor. */
  total: number;
  /** true si el servidor recortó el listado a `limite` (estado Partial/Overflow). */
  truncado: boolean;
  limite: number;
}

export interface KardexFiltro {
  laboratorio_id: string;
  texto?: string;
  tipo_movimiento?: TipoMovimientoKardex | null;
}

/**
 * [PENDIENTE: el esquema no guarda el signo del AJUSTE (cantidad > 0 siempre);
 * se infiere de saldo_resultante. Confirmar con el backend si se agrega columna - Arquitectura]
 */
export type SentidoAjuste = 'INCREMENTO' | 'DISMINUCION';

/** Cuerpo de `POST /api/v1/materiales/kardex/movimiento`. */
export interface RegistrarMovimientoInput {
  laboratorio_id: string;
  insumo_id: string;
  tipo_movimiento: TipoMovimientoKardex;
  /** Lote existente; null solo en INGRESO con lote nuevo. */
  lote_id: string | null;
  /** Concurrencia optimista sobre insumo_lotes.version (412/409 si cambió). */
  lote_version: number | null;
  /** Lote nuevo (solo INGRESO). */
  nuevo_lote?: { lote_codigo: string; fecha_vencimiento: string | null } | null;
  cantidad: number;
  motivo: string | null;
  sentido_ajuste: SentidoAjuste | null;
  /** true si el usuario eligió un lote distinto al sugerido por PEPS (queda auditado). */
  omite_peps: boolean;
}

export interface RegistrarMovimientoResultDTO {
  movimiento: KardexMovimientoDTO;
  lote: InsumoLoteDTO;
}

/* ------------------------------ MSDS (004) ------------------------------ */

/** Fila de `hojas_seguridad_msds`. */
export interface HojaSeguridadMsdsDTO {
  id: string;
  codigo_sustancia: string;
  nombre_sustancia: string;
  pictogramas_sga: string[];
  epp_obligatorio: string[];
  instrucciones_emergencia: string;
  documento_url: string;
  vigente: boolean;
  version: number;
}

/* ------------------------------ RESPEL / RAEE (R2) ------------------------------ */

export type TipoResiduo = 'RESPEL' | 'RAEE';

export interface ResiduoRegistroDTO {
  id: string;
  laboratorio_id: string;
  tipo_residuo: TipoResiduo;
  descripcion: string;
  /** Obligatoria en RESPEL (RF-081). */
  hoja_msds_id: string | null;
  hoja_msds_codigo: string | null;
  /** Obligatorio en RAEE: código institucional del bien dado de baja. */
  codigo_activo: string | null;
  cantidad: number;
  unidad_medida: string;
  fecha_generacion: string;
  observaciones: string | null;
  registrado_por: string;
  registrado_en: string;
}

/** Cuerpo de `POST /api/v1/gestion-ambiental/residuos/registro`. */
export interface RegistrarResiduoInput {
  laboratorio_id: string;
  tipo_residuo: TipoResiduo;
  descripcion: string;
  hoja_msds_id: string | null;
  codigo_activo: string | null;
  cantidad: number;
  unidad_medida: string;
  fecha_generacion: string;
  observaciones: string | null;
}

/* ------------------------------ Custodia de muestras (R2) ------------------------------ */

export type TipoEventoCustodia = 'ENTREGA' | 'RECEPCION';

export interface CustodiaEventoDTO {
  id: string;
  laboratorio_id: string;
  codigo_muestra: string;
  tipo_evento: TipoEventoCustodia;
  entregado_por: string;
  recibido_por: string;
  fecha_evento: string;
  precinto: string | null;
  observaciones: string | null;
  registrado_en: string;
}

/** Cuerpo de `POST /api/v1/laboratorios/muestras/custodia`. */
export interface RegistrarCustodiaInput {
  laboratorio_id: string;
  codigo_muestra: string;
  tipo_evento: TipoEventoCustodia;
  entregado_por: string;
  recibido_por: string;
  fecha_evento: string;
  precinto: string | null;
  observaciones: string | null;
}
