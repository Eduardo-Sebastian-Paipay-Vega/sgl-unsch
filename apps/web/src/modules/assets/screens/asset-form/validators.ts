/**
 * Validadores compartidos del formulario de activo — SCR-008 / SCR-010.
 * RF-009 (código institucional), RF-011 (serie por categoría, RN-ACT-12),
 * RF-012 / RF-060 (especificaciones contra `esquemas_atributos`), RF-013 (ubicación).
 */
import type { AtributoEsquemaDTO, CategoriaDTO, EsquemaAtributosDTO } from '../../adapters/assets.adapter';
import type { AssetFormMode, AssetFormValues, SpecValues } from './types';

export const CODIGO_INSTITUCIONAL_RX = /^[A-Z0-9][A-Z0-9-]{2,49}$/;
export const SBN_RX = /^\d{12}$/;
export const MAX_SERIE = 100;
export const MAX_POSICION = 100;

/** Valores que el backend normaliza como "sin serie" (`serie_normalizada = NULL`). */
const SIN_SERIE = ['S/N', 'N/A', 'SN', 'NA', '-'];

export function esSinSerie(serie: string): boolean {
  return SIN_SERIE.includes(serie.trim().toUpperCase());
}

/** Serie normalizada que se envía al servidor (null si está vacía o es "S/N"/"N/A"). */
export function normalizarSerie(serie: string): string | null {
  const s = serie.trim().toUpperCase();
  if (!s || SIN_SERIE.includes(s)) return null;
  return s;
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function largo(value: string, campo: string): string | undefined {
  const v = value.trim();
  if (!v) return `${campo} es obligatorio.`;
  if (v.length < 2 || v.length > 50) return `${campo} debe tener entre 2 y 50 caracteres.`;
  return undefined;
}

/** Validador de los campos fijos; depende del catálogo de categorías (requiere_serie). */
export function createBaseValidator(categorias: CategoriaDTO[], mode: AssetFormMode) {
  return (v: AssetFormValues): Partial<Record<keyof AssetFormValues, string>> => {
    const e: Partial<Record<keyof AssetFormValues, string>> = {};

    if (mode === 'create') {
      const codigo = v.codigo_institucional.trim();
      if (!codigo) e.codigo_institucional = 'El código institucional es obligatorio.';
      else if (!CODIGO_INSTITUCIONAL_RX.test(codigo))
        e.codigo_institucional = 'Usa de 3 a 50 caracteres: letras A-Z, dígitos y guion; debe iniciar con letra o dígito.';

      const sbn = v.codigo_patrimonial_sbn.trim();
      if (sbn && !SBN_RX.test(sbn)) e.codigo_patrimonial_sbn = 'El código SBN debe tener exactamente 12 dígitos.';

      if (v.fecha_adquisicion && v.fecha_adquisicion.getTime() > Date.now())
        e.fecha_adquisicion = 'La fecha de adquisición no puede ser posterior a hoy.';

      if (v.garantia_hasta && v.fecha_adquisicion && v.garantia_hasta < v.fecha_adquisicion)
        e.garantia_hasta = 'La garantía no puede vencer antes de la fecha de adquisición.';
    }

    if (!v.categoria) e.categoria = 'Selecciona una categoría oficial.';

    const marca = largo(v.marca, 'La marca');
    if (marca) e.marca = marca;
    const modelo = largo(v.modelo, 'El modelo');
    if (modelo) e.modelo = modelo;

    const cat = categorias.find((c) => c.codigo === v.categoria);
    if (v.numero_serie.trim().length > MAX_SERIE) {
      e.numero_serie = `El número de serie admite como máximo ${MAX_SERIE} caracteres.`;
    } else if (cat?.requiere_serie && normalizarSerie(v.numero_serie) === null) {
      e.numero_serie = esSinSerie(v.numero_serie)
        ? `La categoría ${cat.nombre} exige un número de serie real; "S/N" o "N/A" no son válidos (RN-ACT-12).`
        : `La categoría ${cat.nombre} exige número de serie (RN-ACT-12).`;
    }

    if (!v.laboratorio_id) e.laboratorio_id = 'Selecciona el laboratorio donde se ubica el bien.';
    if (v.posicion_fisica.trim().length > MAX_POSICION)
      e.posicion_fisica = `La posición física admite como máximo ${MAX_POSICION} caracteres.`;

    return e;
  };
}

function vacio(value: string | number | null | undefined): boolean {
  return value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
}

export function validarAtributo(attr: AtributoEsquemaDTO, value: string | number | null | undefined): string | undefined {
  if (vacio(value)) return attr.requerido ? `${attr.etiqueta} es obligatorio.` : undefined;
  if (attr.tipo === 'numero') {
    const n = typeof value === 'number' ? value : Number(value);
    if (Number.isNaN(n)) return `${attr.etiqueta} debe ser numérico.`;
    if (attr.minimo !== undefined && n < attr.minimo) return `${attr.etiqueta} debe ser mayor o igual a ${attr.minimo}.`;
    if (attr.maximo !== undefined && n > attr.maximo) return `${attr.etiqueta} debe ser menor o igual a ${attr.maximo}.`;
    return undefined;
  }
  if (attr.tipo === 'opcion') {
    if (attr.opciones && !attr.opciones.includes(String(value))) return `${attr.etiqueta}: opción fuera del esquema.`;
    return undefined;
  }
  if (attr.patron) {
    try {
      if (!new RegExp(attr.patron).test(String(value).trim())) return attr.mensaje_patron ?? `${attr.etiqueta}: formato inválido.`;
    } catch {
      return undefined; // patrón mal formado en el esquema: lo valida el servidor.
    }
  }
  return undefined;
}

/** Validador de especificaciones dinámicas para el esquema vigente (RF-012, RF-060). */
export function createSpecValidator(esquema: EsquemaAtributosDTO | null) {
  return (values: SpecValues): Partial<Record<string, string>> => {
    const e: Partial<Record<string, string>> = {};
    if (!esquema) return e;
    for (const attr of esquema.atributos) {
      const msg = validarAtributo(attr, values[attr.clave]);
      if (msg) e[attr.clave] = msg;
    }
    return e;
  };
}

export { startOfToday };
