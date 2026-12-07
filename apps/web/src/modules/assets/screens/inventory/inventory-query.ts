/**
 * SCR-007 · `/activos` — Estado de consulta del inventario (RF-016, RF-017).
 * Modelo único de filtros + página + orden, su (de)serialización con la URL
 * (`useSearchParams` ↔ `router.replace`) y la conversión a `ListarActivosParams`.
 */
import type {
  CondicionTecnica,
  Disponibilidad,
  ListarActivosParams,
  OrdenActivos,
  SituacionPatrimonial
} from '../../adapters/assets.adapter';
import { CONDICION_VISUAL, DISPONIBILIDAD_VISUAL, SITUACION_VISUAL } from '../../lib/asset-state';

export const ROWS_OPTIONS = [25, 50, 100] as const;
export const DEFAULT_ROWS = 25;
export const DEFAULT_SORT: OrdenActivos = '-actualizado_en';
export const MAX_QUERY_LENGTH = 100;

/** Columnas con ordenamiento de servidor (subconjunto de `OrdenActivos`). */
export const SORTABLE_FIELDS = ['codigo_institucional', 'marca', 'actualizado_en'] as const;
export type SortableField = (typeof SORTABLE_FIELDS)[number];

export interface InventoryFilters {
  q: string;
  laboratorio_id: string | null;
  categorias: string[];
  condicion_tecnica: CondicionTecnica | null;
  disponibilidad: Disponibilidad | null;
  situacion_patrimonial: SituacionPatrimonial | null;
}

export interface InventoryQuery extends InventoryFilters {
  page: number;
  rows: number;
  sort: OrdenActivos;
}

export const EMPTY_FILTERS: InventoryFilters = {
  q: '',
  laboratorio_id: null,
  categorias: [],
  condicion_tecnica: null,
  disponibilidad: null,
  situacion_patrimonial: null
};

/** Claves propias en la URL; el resto (p. ej. `simular`, `rol`) se conserva intacto. */
const URL_KEYS = ['q', 'lab', 'cat', 'ct', 'disp', 'sit', 'page', 'rows', 'sort'] as const;

const UUID_LIKE = /^[A-Za-z0-9-]{1,64}$/;

function oneOf<T extends string>(value: string | null, allowed: readonly string[]): T | null {
  return value && allowed.includes(value) ? (value as T) : null;
}

function isOrden(value: string | null): value is OrdenActivos {
  if (!value) return false;
  const field = value.startsWith('-') ? value.slice(1) : value;
  return (SORTABLE_FIELDS as readonly string[]).includes(field);
}

/** Lee la URL tolerando valores inválidos (se ignoran, nunca bloquean la pantalla). */
export function parseQuery(sp: URLSearchParams): InventoryQuery {
  const page = Number.parseInt(sp.get('page') ?? '', 10);
  const rows = Number.parseInt(sp.get('rows') ?? '', 10);
  const lab = sp.get('lab');
  const sort = sp.get('sort');
  return {
    q: (sp.get('q') ?? '').slice(0, MAX_QUERY_LENGTH),
    laboratorio_id: lab && UUID_LIKE.test(lab) ? lab : null,
    categorias: (sp.get('cat') ?? '')
      .split(',')
      .map((c) => c.trim().toUpperCase())
      .filter((c) => /^[A-Z0-9_]{1,40}$/.test(c)),
    condicion_tecnica: oneOf<CondicionTecnica>(sp.get('ct'), Object.keys(CONDICION_VISUAL)),
    disponibilidad: oneOf<Disponibilidad>(sp.get('disp'), Object.keys(DISPONIBILIDAD_VISUAL)),
    situacion_patrimonial: oneOf<SituacionPatrimonial>(sp.get('sit'), Object.keys(SITUACION_VISUAL)),
    page: Number.isFinite(page) && page >= 1 ? page : 1,
    rows: (ROWS_OPTIONS as readonly number[]).includes(rows) ? rows : DEFAULT_ROWS,
    sort: isOrden(sort) ? sort : DEFAULT_SORT
  };
}

/** Escribe la consulta en la URL conservando los parámetros ajenos a la pantalla. */
export function serializeQuery(query: InventoryQuery, current: URLSearchParams): string {
  const sp = new URLSearchParams(current.toString());
  for (const k of URL_KEYS) sp.delete(k);
  const q = query.q.trim();
  if (q) sp.set('q', q);
  if (query.laboratorio_id) sp.set('lab', query.laboratorio_id);
  if (query.categorias.length) sp.set('cat', query.categorias.join(','));
  if (query.condicion_tecnica) sp.set('ct', query.condicion_tecnica);
  if (query.disponibilidad) sp.set('disp', query.disponibilidad);
  if (query.situacion_patrimonial) sp.set('sit', query.situacion_patrimonial);
  if (query.page > 1) sp.set('page', String(query.page));
  if (query.rows !== DEFAULT_ROWS) sp.set('rows', String(query.rows));
  if (query.sort !== DEFAULT_SORT) sp.set('sort', query.sort);
  return sp.toString();
}

export function toListParams(query: InventoryQuery): ListarActivosParams {
  const q = query.q.trim();
  return {
    q: q || undefined,
    laboratorio_id: query.laboratorio_id,
    categorias: query.categorias.length ? query.categorias : undefined,
    condicion_tecnica: query.condicion_tecnica,
    disponibilidad: query.disponibilidad,
    situacion_patrimonial: query.situacion_patrimonial,
    page: query.page,
    limit: query.rows,
    sort: query.sort
  };
}

export function hasActiveFilters(f: InventoryFilters): boolean {
  return (
    f.q.trim() !== '' ||
    !!f.laboratorio_id ||
    f.categorias.length > 0 ||
    !!f.condicion_tecnica ||
    !!f.disponibilidad ||
    !!f.situacion_patrimonial
  );
}

/** `OrdenActivos` → props `sortField/sortOrder` del DataTable. */
export function sortToTable(sort: OrdenActivos): { sortField: SortableField; sortOrder: 1 | -1 } {
  const desc = sort.startsWith('-');
  return { sortField: (desc ? sort.slice(1) : sort) as SortableField, sortOrder: desc ? -1 : 1 };
}

/** Evento `onSort` del DataTable → `OrdenActivos` (sin orden ⇒ orden por defecto). */
export function tableToSort(field: string | undefined, order: number | null | undefined): OrdenActivos {
  if (!field || !order || !(SORTABLE_FIELDS as readonly string[]).includes(field)) return DEFAULT_SORT;
  return (order < 0 ? `-${field}` : field) as OrdenActivos;
}

export function exportFileName(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `activos-${y}${m}${d}.csv`;
}
