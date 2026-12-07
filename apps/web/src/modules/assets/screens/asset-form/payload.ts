/**
 * Conversión formulario ⇄ DTO — SCR-008 (POST /activos) y SCR-010 (PATCH /activos/:id con If-Match).
 * RF-007, RF-009, RF-012, RF-013, RF-039.
 */
import type {
  ActivoDetalleDTO,
  ActualizarActivoPayload,
  CrearActivoPayload,
  EsquemaAtributosDTO,
  EspecificacionesTecnicas
} from '../../adapters/assets.adapter';
import type { AssetFormValues, SpecValues } from './types';
import { normalizarSerie } from './validators';

/** `Date` → `YYYY-MM-DD` en hora local (sin desfase UTC). */
export function toISODate(d: Date | null): string | null {
  if (!d) return null;
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** `YYYY-MM-DD` → `Date` local. */
export function fromISODate(iso: string | null): Date | null {
  if (!iso) return null;
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function textoONull(v: string): string | null {
  const t = v.trim();
  return t ? t : null;
}

function normSpec(v: string | number | null | undefined): string | number | null {
  if (v === undefined || v === null) return null;
  if (typeof v === 'string') return v.trim() === '' ? null : v.trim();
  return v;
}

/** Especificaciones limitadas a las claves del esquema vigente (JSONB `especificaciones_tecnicas`). */
export function pickSpecs(specs: SpecValues, esquema: EsquemaAtributosDTO | null): EspecificacionesTecnicas {
  const out: EspecificacionesTecnicas = {};
  if (!esquema) return out;
  for (const attr of esquema.atributos) out[attr.clave] = normSpec(specs[attr.clave]);
  return out;
}

export function specsIguales(a: SpecValues, b: SpecValues, esquema: EsquemaAtributosDTO | null): boolean {
  const claves = esquema ? esquema.atributos.map((x) => x.clave) : [...new Set([...Object.keys(a), ...Object.keys(b)])];
  return claves.every((k) => normSpec(a[k]) === normSpec(b[k]));
}

export function toCrearPayload(
  v: AssetFormValues,
  specs: SpecValues,
  esquema: EsquemaAtributosDTO,
  adjuntos: File[]
): CrearActivoPayload {
  return {
    codigo_institucional: v.codigo_institucional.trim().toUpperCase(),
    codigo_patrimonial_sbn: textoONull(v.codigo_patrimonial_sbn),
    categoria: v.categoria ?? '',
    marca: v.marca.trim(),
    modelo: v.modelo.trim(),
    numero_serie: normalizarSerie(v.numero_serie),
    fecha_adquisicion: toISODate(v.fecha_adquisicion),
    laboratorio_id: v.laboratorio_id ?? '',
    puesto_id: v.puesto_id,
    posicion_fisica: textoONull(v.posicion_fisica),
    esquema_atributos_id: esquema.id,
    especificaciones_tecnicas: pickSpecs(specs, esquema),
    garantia_hasta: toISODate(v.garantia_hasta),
    adjuntos
  };
}

/** Valores de formulario a partir del detalle del servidor (baseline de SCR-010). */
export function fromActivo(a: ActivoDetalleDTO): { values: AssetFormValues; specs: SpecValues } {
  return {
    values: {
      codigo_institucional: a.codigo_institucional,
      codigo_patrimonial_sbn: a.codigo_patrimonial_sbn ?? '',
      categoria: a.categoria,
      marca: a.marca,
      modelo: a.modelo,
      numero_serie: a.numero_serie ?? '',
      fecha_adquisicion: fromISODate(a.fecha_adquisicion),
      laboratorio_id: a.laboratorio_id,
      puesto_id: a.puesto_id,
      posicion_fisica: a.posicion_fisica ?? '',
      garantia_hasta: fromISODate(a.garantia_hasta)
    },
    specs: { ...a.especificaciones_tecnicas }
  };
}

/** Campos editables en SCR-010 (RN-ACT-08: nunca `id` ni `codigo_institucional`). */
export const EDITABLE_FIELDS = [
  'categoria',
  'marca',
  'modelo',
  'numero_serie',
  'laboratorio_id',
  'puesto_id',
  'posicion_fisica'
] as const;
export type EditableField = (typeof EDITABLE_FIELDS)[number];

/** Valor comparable/enviable de un campo editable. */
export function editableValue(v: AssetFormValues, k: EditableField): string | null {
  switch (k) {
    case 'numero_serie':
      return normalizarSerie(v.numero_serie);
    case 'marca':
    case 'modelo':
      return v[k].trim();
    case 'posicion_fisica':
      return textoONull(v.posicion_fisica);
    default:
      return v[k];
  }
}

/** Campos fijos cuyo valor difiere de la baseline. */
export function camposCambiados(base: AssetFormValues, actual: AssetFormValues): EditableField[] {
  return EDITABLE_FIELDS.filter((k) => editableValue(base, k) !== editableValue(actual, k));
}

/** Claves de especificación cuyo valor difiere de la baseline. */
export function specsCambiadas(base: SpecValues, actual: SpecValues, esquema: EsquemaAtributosDTO | null): string[] {
  const claves = esquema ? esquema.atributos.map((x) => x.clave) : Object.keys(actual);
  return claves.filter((k) => normSpec(base[k]) !== normSpec(actual[k]));
}

/** PATCH con SOLO los campos cambiados (RF-039). */
export function toPatch(
  base: AssetFormValues,
  baseSpecs: SpecValues,
  actual: AssetFormValues,
  specs: SpecValues,
  esquema: EsquemaAtributosDTO | null
): ActualizarActivoPayload {
  const patch: ActualizarActivoPayload = {};
  for (const k of camposCambiados(base, actual)) {
    const val = editableValue(actual, k);
    if (k === 'numero_serie' || k === 'puesto_id' || k === 'posicion_fisica') patch[k] = val;
    else if (val !== null) patch[k] = val;
  }
  if (specsCambiadas(baseSpecs, specs, esquema).length > 0) {
    patch.especificaciones_tecnicas = pickSpecs(specs, esquema);
  }
  return patch;
}
