/**
 * Tipos compartidos del formulario de activo — SCR-008 (alta) y SCR-010 (edición).
 * RF-007, RF-009, RF-011, RF-012, RF-013, RF-060.
 */

/** Valores editables del formulario (las fechas viajan como `Date` en la UI). */
export interface AssetFormValues {
  codigo_institucional: string;
  codigo_patrimonial_sbn: string;
  categoria: string | null;
  marca: string;
  modelo: string;
  numero_serie: string;
  fecha_adquisicion: Date | null;
  laboratorio_id: string | null;
  puesto_id: string | null;
  posicion_fisica: string;
  garantia_hasta: Date | null;
}

/** Especificaciones técnicas dinámicas (clave del esquema → valor). */
export type SpecValues = Record<string, string | number | null>;

export type AssetFormMode = 'create' | 'edit';

export const EMPTY_ASSET_FORM: AssetFormValues = {
  codigo_institucional: '',
  codigo_patrimonial_sbn: '',
  categoria: null,
  marca: '',
  modelo: '',
  numero_serie: '',
  fecha_adquisicion: null,
  laboratorio_id: null,
  puesto_id: null,
  posicion_fisica: '',
  garantia_hasta: null
};

/** Etiquetas legibles de los campos (tabla de conflicto 412, mensajes). */
export const FIELD_LABEL: Record<keyof AssetFormValues, string> = {
  codigo_institucional: 'Código institucional',
  codigo_patrimonial_sbn: 'Código patrimonial SBN',
  categoria: 'Categoría',
  marca: 'Marca',
  modelo: 'Modelo',
  numero_serie: 'Número de serie',
  fecha_adquisicion: 'Fecha de adquisición',
  laboratorio_id: 'Laboratorio',
  puesto_id: 'Puesto de trabajo',
  posicion_fisica: 'Posición física',
  garantia_hasta: 'Garantía hasta'
};
