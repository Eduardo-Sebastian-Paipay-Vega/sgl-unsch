/**
 * @frontend-first-stub
 * DTOs (snake_case) de SCR-014 `/contratos-licencias` — Garantías, contratos de
 * soporte y licencias de software (RF-066, RF-067 · R2 · CU-ACT-66, CU-ACT-67).
 *
 * Las tablas `garantias_contratos` y `licencias_software` están pendientes de una
 * migración R2 posterior a `005` (00_relacional.md §3). Estos tipos fijan el
 * contrato del frontend; al migrar se mueven a `packages/contracts/src/assets/`.
 */

/** Pestaña de la pantalla (CMP-003). */
export type PestanaContratos = 'contratos' | 'licencias';

/** Tipo de registro. GARANTIA/CONTRATO_SOPORTE → RF-066; LICENCIA_SOFTWARE → RF-067. */
export type TipoContratoLicencia = 'GARANTIA' | 'CONTRATO_SOPORTE' | 'LICENCIA_SOFTWARE';

/**
 * Rango de vigencia calculado a partir de `dias_restantes` (bandas excluyentes):
 * VENCIDO (< 0) · D30 (0–30) · D60 (31–60) · D90 (61–90) · VIGENTE (> 90).
 */
export type RangoVigencia = 'VENCIDO' | 'D30' | 'D60' | 'D90' | 'VIGENTE';

export interface ContratoLicenciaDTO {
  id: string;
  tipo: TipoContratoLicencia;
  nombre: string;
  proveedor: string;
  /** Asientos adquiridos (licencias) o equipos cubiertos (garantía/contrato). */
  cantidad_licencias: number;
  /** Activos vinculados (`activos.id`). Nunca supera `cantidad_licencias`. */
  activos_asignados_ids: string[];
  asientos_usados: number;
  /** ISO `YYYY-MM-DD`. */
  fecha_inicio: string;
  /** ISO `YYYY-MM-DD`. Siempre posterior a `fecha_inicio`. */
  fecha_vencimiento: string;
  dias_restantes: number;
  vigencia: RangoVigencia;
  creado_en: string;
  version: number;
}

export interface ListarContratosParams {
  pestana: PestanaContratos;
  /** Texto libre sobre nombre y proveedor. */
  q?: string;
  vigencia?: RangoVigencia | null;
  /** Solo pestaña `contratos`. */
  tipo?: Extract<TipoContratoLicencia, 'GARANTIA' | 'CONTRATO_SOPORTE'> | null;
  /** Base 0. */
  page: number;
  page_size: number;
}

export interface PaginaContratosDTO {
  items: ContratoLicenciaDTO[];
  total: number;
  page: number;
  page_size: number;
}

export interface ConteoVencimientosDTO {
  vencidos: number;
  d30: number;
  d60: number;
  d90: number;
  total: number;
}

export interface ResumenVencimientosDTO {
  contratos: ConteoVencimientosDTO;
  licencias: ConteoVencimientosDTO;
  calculado_en: string;
}

export interface GuardarContratoLicenciaInput {
  tipo: TipoContratoLicencia;
  nombre: string;
  proveedor: string;
  cantidad_licencias: number;
  fecha_inicio: string;
  fecha_vencimiento: string;
}

/** Activo elegible para asignación: `situacion_patrimonial <> 'DE_BAJA'`. */
export interface ActivoElegibleDTO {
  id: string;
  codigo_institucional: string;
  categoria: string;
  marca: string;
  modelo: string;
  laboratorio_codigo_sala: string;
  situacion_patrimonial: 'ACTIVO' | 'BAJA_EN_TRAMITE';
}
