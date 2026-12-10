/**
 * Núcleo común de los adaptadores DTO del módulo M3 (support: SCR-017..024).
 *
 * - Sesión: el rol sale de la sesión real (`GET /auth/me` → `session-store`); ya no se lee `?rol=`.
 * - Errores: `SupportAdapterError` conserva estado HTTP, código de negocio RFC 9457,
 *   `Retry-After` y el `correlationId` del servidor como `traceId`.
 * - Funcionalidades R2/R3 o sin endpoint aprobado: `deferredSupportError` (501 `FEATURE_DEFERRED`).
 * - Catálogos reales (laboratorios, activos, técnicos) y utilidades de enriquecimiento de DTO.
 */

import type {
  AssetSummaryDto,
  LaboratoryDto,
  PaginatedResult,
  UserProfileDto
} from '@sgl-unsch/contracts';
import { apiFetch, toQuery } from '@/shared/api/client';
import {
  DeferredFeatureError,
  type DeferredRelease,
  isAbortError,
  isDeferredFeatureError,
  normalizeApiError
} from '@/shared/api/errors';
import { getCurrentSession } from '@/shared/session/session-store';

export type SupportRole =
  | 'ADMIN'
  | 'RESPONSABLE_FACULTAD'
  | 'RESPONSABLE_LAB'
  | 'TECNICO';

export const SUPPORT_ROLES: readonly SupportRole[] = [
  'ADMIN',
  'RESPONSABLE_FACULTAD',
  'RESPONSABLE_LAB',
  'TECNICO'
] as const;

export interface SupportSessionDTO {
  usuarioId: string;
  rol: SupportRole;
  nombre: string;
  facultadId?: string;
  laboratorioIds?: string[];
}

/**
 * Sesión RBAC vigente para el módulo M3, tomada de la sesión real (`GET /auth/me`).
 * Si la sesión aún no se cargó se usa `TECNICO` (mínimo privilegio): el rol solo decide
 * qué acciones muestra la UI; la autorización real la aplica la API (`DynamicRbacGuard`).
 *
 * @param _fallback Se conserva por compatibilidad de firma; ya no se usa (el rol por
 *   defecto sin sesión es siempre `TECNICO`).
 */
export function obtenerSesionSupport(_fallback: SupportRole = 'TECNICO'): SupportSessionDTO {
  const session = getCurrentSession();
  if (!session) {
    return { usuarioId: '', rol: 'TECNICO', nombre: '' };
  }
  return {
    usuarioId: session.usuario.id,
    rol: session.rol,
    nombre: session.usuario.nombreCompleto,
    facultadId: session.scope.facultadIds?.[0],
    laboratorioIds: session.scope.laboratorioIds
  };
}

/** Nombre del usuario si coincide con la sesión actual; `''` si la API no expone el dato. */
export function resolveUserName(userId: string | null | undefined): string {
  if (!userId) return '';
  const session = getCurrentSession();
  return session && session.usuario.id === userId ? session.usuario.nombreCompleto : '';
}

/* ------------------------------ Errores tipados ------------------------------ */

export type SupportErrorCode =
  | 'NETWORK'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'ASSET_DECOMMISSIONED'
  | 'ILLEGAL_STATE_TRANSITION'
  | 'PRECONDITION_FAILED'
  | 'PAYLOAD_TOO_LARGE'
  | 'CONFLICT'
  | 'INSUFFICIENT_STOCK'
  | 'UNPROCESSABLE'
  | 'UNAUTHORIZED'
  | 'TIMEOUT'
  | 'TOO_MANY_REQUESTS'
  | 'FEATURE_DEFERRED'
  | 'INTERNAL'
  // Códigos de negocio RFC 9457 que define la API (p. ej. `INCIDENT_NOT_FOUND`).
  | (string & {});

export class SupportAdapterError<TDetail = unknown> extends Error {
  readonly status: number;
  readonly code: SupportErrorCode;
  readonly traceId: string;
  readonly retryAfterSeconds?: number;
  readonly field?: string;
  readonly detail?: TDetail;

  constructor(init: {
    status: number;
    code: SupportErrorCode;
    message: string;
    field?: string;
    detail?: TDetail;
    retryAfterSeconds?: number;
    /** `correlationId` del servidor; si falta se genera uno local. */
    traceId?: string;
  }) {
    super(init.message);
    this.name = 'SupportAdapterError';
    this.status = init.status;
    this.code = init.code;
    this.traceId = init.traceId ?? createSupportTraceId();
    this.retryAfterSeconds = init.retryAfterSeconds;
    this.field = init.field;
    this.detail = init.detail;
  }
}

export function isSupportAdapterError(error: unknown): error is SupportAdapterError {
  return error instanceof SupportAdapterError;
}

export function createSupportTraceId(): string {
  return `trc-${randomHex(4)}-${randomHex(3)}`;
}

/**
 * Traduce cualquier error de `apiFetch*` a `SupportAdapterError` con `normalizeApiError`.
 * Los `AbortError` y los `SupportAdapterError` se devuelven sin envolver.
 */
export function toSupportAdapterError(error: unknown): unknown {
  if (isSupportAdapterError(error) || isAbortError(error)) return error;
  if (isDeferredFeatureError(error)) {
    return new SupportAdapterError({
      status: 501,
      code: 'FEATURE_DEFERRED',
      message: error.message,
      traceId: error.traceId,
      detail: { rf: error.rf, release: error.release }
    });
  }
  const n = normalizeApiError(error);
  return new SupportAdapterError({
    status: n.status,
    code: n.code,
    message: n.message,
    retryAfterSeconds: n.retryAfterSeconds,
    field: n.field,
    traceId: n.traceId
  });
}

/** Ejecuta una llamada a la API y traduce sus errores a `SupportAdapterError`. */
export async function supportCall<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw toSupportAdapterError(error);
  }
}

/** Error controlado para funcionalidades R2/R3 o sin endpoint aprobado (PD-R05). */
export function deferredSupportError(
  rf: string,
  release: DeferredRelease | 'PENDIENTE_ESPECIFICACION',
  feature?: string
): SupportAdapterError<{ rf: string; release: string }> {
  const d = new DeferredFeatureError(rf, release, feature);
  return new SupportAdapterError({
    status: 501,
    code: 'FEATURE_DEFERRED',
    message: d.message,
    traceId: d.traceId,
    detail: { rf, release }
  });
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const h = randomHex(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20)}${randomHex(4)}`;
}

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function describeSupportError(error: unknown): {
  summary: string;
  detail: string;
  traceId?: string;
} {
  if (isSupportAdapterError(error)) {
    const summary =
      error.status === 0
        ? 'Sin conexión'
        : error.code === 'FEATURE_DEFERRED'
          ? 'Funcionalidad no disponible'
          : `Error ${error.status}`;
    return { summary, detail: error.message, traceId: error.traceId };
  }
  if (error instanceof Error) {
    return { summary: 'Error inesperado', detail: error.message };
  }
  return { summary: 'Error inesperado', detail: 'Ocurrió un problema al procesar la solicitud.' };
}

/* ------------------------------ Lectura de filas de la API ------------------------------ */

/**
 * Varias respuestas de M3 devuelven la fila de BD tal cual (snake_case) y otras el DTO
 * (camelCase). Lee el primer valor definido entre las claves dadas.
 */
export function readField<T = unknown>(row: unknown, ...keys: string[]): T | undefined {
  if (!row || typeof row !== 'object') return undefined;
  const rec = row as Record<string, unknown>;
  for (const key of keys) {
    const value = rec[key];
    if (value !== undefined && value !== null) return value as T;
  }
  return undefined;
}

export function readString(row: unknown, ...keys: string[]): string {
  const value = readField(row, ...keys);
  if (value === undefined) return '';
  return value instanceof Date ? value.toISOString() : String(value);
}

export function readOptionalString(row: unknown, ...keys: string[]): string | undefined {
  const value = readString(row, ...keys);
  return value === '' ? undefined : value;
}

export function readNumber(row: unknown, ...keys: string[]): number {
  const value = Number(readField(row, ...keys));
  return Number.isFinite(value) ? value : 0;
}

/* ------------------------------ Catálogos M3 ------------------------------ */

export interface SupportLabCatalogDTO {
  id: string;
  codigoSala: string;
  nombre: string;
  facultadId: string;
  facultadNombre: string;
  pabellon: string;
}

export interface SupportTecnicoCatalogDTO {
  id: string;
  nombreCompleto: string;
  especialidad: string;
  laboratorioIds: string[];
  activo: boolean;
}

export type CondicionTecnicaActivo = 'OPERATIVO' | 'EN_FALLA' | 'EN_MANTENIMIENTO';
export type SituacionPatrimonialActivo = 'ACTIVO' | 'BAJA_EN_TRAMITE' | 'DE_BAJA';

export interface SupportAssetCatalogDTO {
  id: string;
  codigoPatrimonial: string;
  denominacion: string;
  marca: string;
  modelo: string;
  laboratorioId: string;
  condicionTecnica: CondicionTecnicaActivo;
  situacionPatrimonial: SituacionPatrimonialActivo;
}

/**
 * @deprecated Catálogos estáticos del prototipo (identificadores no UUID). Las pantallas aún
 * los usan para sus selectores; deben migrar a `listarLaboratoriosSupport`,
 * `listarActivosSupport` y `listarTecnicosAsignables` (la API rechaza estos ids).
 */
export const SUPPORT_LABS: SupportLabCatalogDTO[] = [
  {
    id: 'lab-sis-01',
    codigoSala: 'FIMC-LAB01',
    nombre: 'Laboratorio de Cómputo I — Redes y Sistemas',
    facultadId: 'fac-fimc',
    facultadNombre: 'Facultad de Ingeniería de Minas, Geología y Civil',
    pabellon: 'Pabellón H · 2.º Piso'
  },
  {
    id: 'lab-red-02',
    codigoSala: 'FIMC-LAB02',
    nombre: 'Laboratorio de Telemática y Servidores',
    facultadId: 'fac-fimc',
    facultadNombre: 'Facultad de Ingeniería de Minas, Geología y Civil',
    pabellon: 'Pabellón H · 3.er Piso'
  },
  {
    id: 'lab-qui-01',
    codigoSala: 'FIQ-LAB01',
    nombre: 'Laboratorio de Química Analítica e Instrumental',
    facultadId: 'fac-fiq',
    facultadNombre: 'Facultad de Ingeniería Química y Metalurgia',
    pabellon: 'Pabellón Q · 1.er Piso'
  },
  {
    id: 'lab-bio-01',
    codigoSala: 'FCB-LAB03',
    nombre: 'Laboratorio de Microbiología y Bioseguridad',
    facultadId: 'fac-fcb',
    facultadNombre: 'Facultad de Ciencias Biológicas',
    pabellon: 'Pabellón B · 1.er Piso'
  }
];

/** @deprecated Ver `SUPPORT_LABS`; usar `listarTecnicosAsignables`. */
export const SUPPORT_TECNICOS: SupportTecnicoCatalogDTO[] = [
  {
    id: 'usr-tec-01',
    nombreCompleto: 'Téc. Marco Flores Quispe',
    especialidad: 'Hardware TI y Redes',
    laboratorioIds: ['lab-sis-01', 'lab-red-02', 'lab-qui-01', 'lab-bio-01'],
    activo: true
  },
  {
    id: 'usr-tec-02',
    nombreCompleto: 'Téc. Elena Palomino Rojas',
    especialidad: 'Instrumental Analítico y Metrología',
    laboratorioIds: ['lab-qui-01', 'lab-bio-01'],
    activo: true
  },
  {
    id: 'usr-tec-03',
    nombreCompleto: 'Téc. Jorge Cárdenas Vila',
    especialidad: 'Infraestructura Eléctrica y Cómputo',
    laboratorioIds: ['lab-sis-01', 'lab-red-02'],
    activo: true
  }
];

/** @deprecated Ver `SUPPORT_LABS`; usar `listarActivosSupport`. */
export const SUPPORT_ASSETS: SupportAssetCatalogDTO[] = [
  {
    id: 'ast-pc-001',
    codigoPatrimonial: '740899500001',
    denominacion: 'Workstation Dell OptiPlex 7090',
    marca: 'Dell',
    modelo: 'OptiPlex 7090',
    laboratorioId: 'lab-sis-01',
    condicionTecnica: 'EN_FALLA',
    situacionPatrimonial: 'ACTIVO'
  },
  {
    id: 'ast-sw-002',
    codigoPatrimonial: '740899500018',
    denominacion: 'Switch Core Cisco Catalyst 9200L',
    marca: 'Cisco',
    modelo: 'C9200L-48P',
    laboratorioId: 'lab-red-02',
    condicionTecnica: 'EN_FALLA',
    situacionPatrimonial: 'ACTIVO'
  },
  {
    id: 'ast-bal-003',
    codigoPatrimonial: '602204100004',
    denominacion: 'Balanza Analítica Precisión 0.1 mg',
    marca: 'Sartorius',
    modelo: 'Entris II BCE224',
    laboratorioId: 'lab-qui-01',
    condicionTecnica: 'OPERATIVO',
    situacionPatrimonial: 'ACTIVO'
  },
  {
    id: 'ast-esp-004',
    codigoPatrimonial: '602204100019',
    denominacion: 'Espectrofotómetro UV-Vis Doble Haz',
    marca: 'Shimadzu',
    modelo: 'UV-1900i',
    laboratorioId: 'lab-qui-01',
    condicionTecnica: 'EN_MANTENIMIENTO',
    situacionPatrimonial: 'ACTIVO'
  },
  {
    id: 'ast-mic-005',
    codigoPatrimonial: '602204100042',
    denominacion: 'Microscopio Trinocular de Fluorescencia',
    marca: 'Olympus',
    modelo: 'CX43',
    laboratorioId: 'lab-bio-01',
    condicionTecnica: 'OPERATIVO',
    situacionPatrimonial: 'ACTIVO'
  },
  {
    id: 'ast-pc-006',
    codigoPatrimonial: '740899500088',
    denominacion: 'Estación de Trabajo HP ProDesk 600',
    marca: 'HP',
    modelo: 'ProDesk 600 G6',
    laboratorioId: 'lab-sis-01',
    condicionTecnica: 'OPERATIVO',
    situacionPatrimonial: 'ACTIVO'
  },
  {
    id: 'ast-ups-007',
    codigoPatrimonial: '740899500099',
    denominacion: 'UPS Online 6 kVA Rackeable',
    marca: 'APC',
    modelo: 'Smart-UPS SRT6000',
    laboratorioId: 'lab-red-02',
    condicionTecnica: 'OPERATIVO',
    situacionPatrimonial: 'ACTIVO'
  },
  {
    id: 'ast-baja-008',
    codigoPatrimonial: '740899500900',
    denominacion: 'Proyector Multimedia Obsoleto (Dado de Baja)',
    marca: 'Epson',
    modelo: 'EB-S31',
    laboratorioId: 'lab-sis-01',
    condicionTecnica: 'EN_FALLA',
    situacionPatrimonial: 'DE_BAJA'
  }
];

function mapLab(lab: LaboratoryDto): SupportLabCatalogDTO {
  return {
    id: lab.id,
    codigoSala: lab.codigoSala,
    nombre: lab.nombreLab,
    // `LaboratoryDto` expone `escuelaId`, no la facultad: quedan vacíos.
    facultadId: '',
    facultadNombre: '',
    pabellon: [lab.pabellon, lab.piso].filter(Boolean).join(' · ')
  };
}

function mapAsset(asset: AssetSummaryDto): SupportAssetCatalogDTO {
  return {
    id: asset.id,
    codigoPatrimonial: asset.codigoPatrimonialSbn ?? asset.codigoInstitucional,
    // La API no tiene «denominación»: se compone con categoría, marca y modelo reales.
    denominacion: [asset.categoria, asset.marca, asset.modelo].filter(Boolean).join(' '),
    marca: asset.marca,
    modelo: asset.modelo,
    laboratorioId: asset.laboratorioId,
    condicionTecnica: asset.condicionTecnica as CondicionTecnicaActivo,
    situacionPatrimonial: asset.situacionPatrimonial as SituacionPatrimonialActivo
  };
}

/** Laboratorios visibles para el ámbito de la sesión (`GET /laboratorios`, RF-005). */
export async function listarLaboratoriosSupport(signal?: AbortSignal): Promise<SupportLabCatalogDTO[]> {
  return supportCall(async () => {
    const res = await apiFetch<LaboratoryDto[]>('/laboratorios', { signal });
    return (res.data ?? []).map(mapLab);
  });
}

/** Activos de un laboratorio (`GET /activos?laboratorioId=…`, RF-016). Primera página de 100. */
export async function listarActivosSupport(
  filters: { laboratorioId?: string | null },
  signal?: AbortSignal
): Promise<SupportAssetCatalogDTO[]> {
  return supportCall(async () => {
    const res = await apiFetch<PaginatedResult<AssetSummaryDto>>(
      `/activos${toQuery({ laboratorioId: filters.laboratorioId, page: 1, pageSize: 100 })}`,
      { signal }
    );
    return (res.data?.items ?? []).map(mapAsset);
  });
}

/**
 * Técnicos asignables (RF-023).
 * - ADMIN: `GET /usuarios?estadoCuenta=ACTIVO` (único endpoint de usuarios; solo ADMIN) filtrado por rol `TECNICO`.
 * - TECNICO: solo él mismo (derivable de la sesión).
 * - RESPONSABLE_LAB / RESPONSABLE_FACULTAD: no existe endpoint accesible → `FEATURE_DEFERRED`
 *   (`PENDIENTE_ESPECIFICACION`). `especialidad` queda vacía (la API no la expone).
 */
export async function listarTecnicosAsignables(signal?: AbortSignal): Promise<SupportTecnicoCatalogDTO[]> {
  const session = getCurrentSession();
  const rol = session?.rol ?? 'TECNICO';
  if (rol === 'ADMIN') {
    return supportCall(async () => {
      const res = await apiFetch<PaginatedResult<UserProfileDto>>(
        `/usuarios${toQuery({ estadoCuenta: 'ACTIVO', page: 1, pageSize: 100 })}`,
        { signal }
      );
      return (res.data?.items ?? [])
        .filter((u) => (u.roles as string[]).includes('TECNICO'))
        .map((u) => ({
          id: u.id,
          nombreCompleto: u.nombreCompleto,
          especialidad: '',
          laboratorioIds: u.scope?.laboratorioIds ?? [],
          activo: u.estaActivo
        }));
    });
  }
  if (rol === 'TECNICO' && session) {
    return [
      {
        id: session.usuario.id,
        nombreCompleto: session.usuario.nombreCompleto,
        especialidad: '',
        laboratorioIds: session.scope.laboratorioIds ?? [],
        activo: true
      }
    ];
  }
  throw deferredSupportError(
    'RF-023',
    'PENDIENTE_ESPECIFICACION',
    'El catálogo de técnicos para tu rol'
  );
}

/* ------------------------------ Enriquecimiento de DTO ------------------------------ */

export interface LabRef {
  codigoSala: string;
  nombre: string;
}

export interface AssetRef {
  codigoPatrimonial: string;
  denominacion: string;
  condicionTecnica: CondicionTecnicaActivo;
}

/** Máximo de activos distintos que se resuelven por listado (evita N peticiones ilimitadas). */
export const MAX_ASSET_LOOKUPS = 50;

/**
 * Índice de laboratorios para completar código y nombre. Best-effort: si la consulta
 * falla (salvo cancelación) se devuelve un índice vacío y los campos quedan en `''`.
 */
export async function fetchLabIndex(signal?: AbortSignal): Promise<Map<string, LabRef>> {
  try {
    const res = await apiFetch<LaboratoryDto[]>('/laboratorios', { signal });
    return new Map((res.data ?? []).map((l) => [l.id, { codigoSala: l.codigoSala, nombre: l.nombreLab }]));
  } catch (error) {
    if (isAbortError(error)) throw error;
    return new Map();
  }
}

/**
 * Resuelve los activos referenciados con `GET /activos/{id}` (máx. `MAX_ASSET_LOOKUPS`).
 * Best-effort: un activo que no se pueda leer queda fuera del índice.
 */
export async function fetchAssetIndex(
  ids: Array<string | null | undefined>,
  signal?: AbortSignal
): Promise<Map<string, AssetRef>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))].slice(0, MAX_ASSET_LOOKUPS);
  const results = await Promise.allSettled(
    unique.map((id) => apiFetch<AssetSummaryDto>(`/activos/${encodeURIComponent(id)}`, { signal }))
  );
  const index = new Map<string, AssetRef>();
  results.forEach((r, i) => {
    if (r.status === 'rejected') {
      if (isAbortError(r.reason)) throw r.reason;
      return;
    }
    if (!r.value.data) return;
    const a = mapAsset(r.value.data);
    index.set(unique[i], {
      codigoPatrimonial: a.codigoPatrimonial,
      denominacion: a.denominacion,
      condicionTecnica: a.condicionTecnica
    });
  });
  return index;
}
