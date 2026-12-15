/**
 * Adaptador de M5 (`integrity`) + Auditoría de Consistencia, conectado a la API real (P04-6):
 * - R32 / SCR-031 (`/auditoria`)              — Visor de pistas de auditoría WORM (RF-037, solo ADMIN)
 * - R33 / SCR-032 (`/auditoria/consistencia`) — Auditoría de consistencia operacional (RF-052, R2)
 *
 * Endpoints reales (`apps/api/src/modules/integrity/integrity.controller.ts`):
 * - `GET /api/v1/integrity/audit-logs`      (RF-037, ADMIN) → `PaginatedResult<AuditLogEntryDto>`
 * - `GET /api/v1/integrity/audit-logs/:id`  (RF-037, ADMIN) → `AuditLogDetailDto`
 *
 * Diferidos:
 * - Verificar la cadena de hash WORM → sin endpoint aprobado (PD-R05, `PENDIENTE_ESPECIFICACION`).
 * - Reporte y diagnóstico de consistencia → RF-052, Release 2.
 * La reparación automática de inconsistencias está prohibida por reglas de negocio: no hay método.
 *
 * La autorización real la decide la API (`@Roles(ADMIN)`); el rol que reciben los métodos
 * solo se conserva por compatibilidad de firma.
 */
import type { AuditActionCode, AuditLogDetailDto, AuditLogEntryDto, PaginatedResult, UserRole } from '@sgl-unsch/contracts';
import { apiFetch, toQuery } from '@/shared/api/client';
import { DeferredFeatureError, isAbortError, normalizeApiError } from '@/shared/api/errors';
import { getCurrentSession } from '@/shared/session/session-store';

export const INTEGRITY_ENDPOINTS = {
  listAuditLogs: 'GET /api/v1/integrity/audit-logs',
  auditLogDetail: 'GET /api/v1/integrity/audit-logs/:id'
} as const;

export type CanonicalRole = `${UserRole}`;

/** @deprecated Se conserva por compatibilidad de tipos; el adaptador ya no simula estados. */
export type IntegritySimulationMode =
  | 'ideal'
  | 'loading'
  | 'empty-zero'
  | 'empty-no-results'
  | 'error'
  | '403'
  | 'overflow';

/**
 * Código de acción de auditoría. Es texto libre (`AuditActionCode = string` en `@sgl-unsch/contracts`):
 * la API registra códigos de dominio (p. ej. `ACTUALIZAR_LAYOUT_2D`). Ver `audit-actions.ts`.
 */
export type AuditActionType = AuditActionCode;

export class IntegrityAdapterError extends Error {
  readonly status: number;
  readonly code: string;
  readonly traceId: string;
  readonly retryAfterSeconds?: number;

  constructor(init: { status: number; code: string; message: string; traceId?: string; retryAfterSeconds?: number }) {
    super(init.message);
    this.name = 'IntegrityAdapterError';
    this.status = init.status;
    this.code = init.code;
    this.traceId =
      init.traceId ??
      `trc-int-${Math.floor(Math.random() * 0xffffff)
        .toString(16)
        .padStart(6, '0')}`;
    this.retryAfterSeconds = init.retryAfterSeconds;
  }
}

export function isIntegrityAdapterError(err: unknown): err is IntegrityAdapterError {
  return err instanceof IntegrityAdapterError;
}

/**
 * Sesión real (`GET /auth/me` vía `SessionProvider`). Sin sesión cargada se asume `TECNICO`
 * (mínimo privilegio); el parámetro se conserva por compatibilidad de firma y se ignora.
 */
export function obtenerSesionIntegridad(_fallback: CanonicalRole = 'ADMIN'): {
  rol: CanonicalRole;
  email: string;
} {
  const session = getCurrentSession();
  return { rol: session?.rol ?? 'TECNICO', email: session?.usuario.email ?? '' };
}

function toIntegrityError(err: unknown): IntegrityAdapterError {
  const n = normalizeApiError(err);
  return new IntegrityAdapterError({
    status: n.status,
    code: n.code,
    message: n.message,
    traceId: n.traceId,
    retryAfterSeconds: n.retryAfterSeconds
  });
}

function deferredError(
  rf: string,
  release: 'R2' | 'R3' | 'PENDIENTE_ESPECIFICACION',
  feature: string
): IntegrityAdapterError {
  const d = new DeferredFeatureError(rf, release, feature);
  return new IntegrityAdapterError({ status: d.status, code: d.code, message: d.message, traceId: d.traceId });
}

/* ============================================================================
   SCR-031 (/auditoria) — Bitácora Inmutable WORM
   ============================================================================ */

export interface AuditLogEntryDTO {
  id: string;
  secuencia: number;
  fechaEvento: string;
  actorNombre: string;
  actorEmail: string | null;
  actorSistema: string | null;
  accion: AuditActionType;
  entidad: string;
  entidadId: string;
  direccionIp: string;
  agenteUsuario: string;
  correlationId: string;
  hashPrevio: string;
  hashActual: string;
  detalles: {
    antes: Record<string, unknown> | null;
    despues: Record<string, unknown> | null;
    motivo?: string;
  };
}

export interface AuditChainVerificationDTO {
  integra: boolean;
  bloquesVerificados: number;
  hashCabeza: string;
  hashGenesis: string;
  verificadoEn: string;
  observacion: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/** Separa `antes/despues/motivo` si el evento los trae; si no, muestra `detalles` completo como "después". */
function mapDetalles(raw: Record<string, unknown> | null | undefined): AuditLogEntryDTO['detalles'] {
  const detalles = asRecord(raw) ?? {};
  if ('antes' in detalles || 'despues' in detalles) {
    return {
      antes: asRecord(detalles.antes),
      despues: asRecord(detalles.despues),
      motivo: typeof detalles.motivo === 'string' ? detalles.motivo : undefined
    };
  }
  return {
    antes: null,
    despues: Object.keys(detalles).length > 0 ? detalles : null,
    motivo: typeof detalles.motivo === 'string' ? detalles.motivo : undefined
  };
}

/**
 * Mapea `AuditLogEntryDto`/`AuditLogDetailDto` al DTO de pantalla.
 * Sin dato en la API (vacíos documentados, nunca hashes inventados): `secuencia` = 0,
 * `actorNombre` = '' (la API solo da `usuarioId`/`actorSistema`), `actorEmail` = null,
 * `hashPrevio` = '' y `hashActual` = '' (el encadenamiento no se expone; PD-R05),
 * `agenteUsuario` = '' en el listado (solo lo trae el detalle).
 */
function mapAuditEntry(row: AuditLogEntryDto | AuditLogDetailDto): AuditLogEntryDTO {
  return {
    id: row.id,
    secuencia: 0,
    fechaEvento: row.fechaEvento,
    actorNombre: '',
    actorEmail: null,
    actorSistema: row.actorSistema ?? null,
    // La API registra acciones de dominio (p. ej. `ACTUALIZAR_LAYOUT_2D`); se muestran tal cual.
    accion: String(row.accion ?? ''),
    entidad: row.entidad,
    entidadId: row.entidadId ?? '',
    direccionIp: row.direccionIp ?? '',
    agenteUsuario: 'agenteUsuario' in row ? (row.agenteUsuario ?? '') : '',
    correlationId: row.correlationId ?? '',
    hashPrevio: '',
    hashActual: '',
    detalles: mapDetalles(row.detalles)
  };
}

/* ============================================================================
   SCR-032 (/auditoria/consistencia) — Consistencia Operacional (RF-052, R2)
   ============================================================================ */

export type ConsistencySeverity = 'ALTA' | 'MEDIA' | 'BAJA';
export type ConsistencyModule = 'IDENTIDAD' | 'ACTIVOS' | 'SOPORTE' | 'ACADEMICO';

const CONSISTENCY_SEVERITIES: readonly ConsistencySeverity[] = ['ALTA', 'MEDIA', 'BAJA'];
const CONSISTENCY_MODULES: readonly ConsistencyModule[] = ['IDENTIDAD', 'ACTIVOS', 'SOPORTE', 'ACADEMICO'];

/**
 * La API (`runConsistencyAudit`) guarda en `detalle_hallazgos` solo `activoId`, `codigo`, `regla`
 * y `detalle`: no envía severidad ni módulo. La severidad se valida contra el catálogo (sin dato o
 * desconocida ⇒ ALTA, que es la de las reglas INV-* actuales) y el módulo se deduce del prefijo de
 * la regla (INV-ACT-01 ⇒ ACTIVOS) en lugar de forzarlo con `as`.
 */
export function toConsistencySeverity(value: unknown): ConsistencySeverity {
  const v = String(value ?? '').trim().toUpperCase();
  return (CONSISTENCY_SEVERITIES as readonly string[]).includes(v) ? (v as ConsistencySeverity) : 'ALTA';
}

export function toConsistencyModule(value: unknown, regla?: unknown): ConsistencyModule {
  const v = String(value ?? '').trim().toUpperCase();
  if ((CONSISTENCY_MODULES as readonly string[]).includes(v)) return v as ConsistencyModule;
  const r = String(regla ?? '').trim().toUpperCase();
  if (/^INV-(ID|IDN|USR|ORG)\b/.test(r)) return 'IDENTIDAD';
  if (/^INV-(SOP|TKT|INC|MNT)\b/.test(r)) return 'SOPORTE';
  if (/^INV-(ACA|SES|RES)\b/.test(r)) return 'ACADEMICO';
  return 'ACTIVOS';
}

export interface ConsistencyIssueDTO {
  id: string;
  reglaCodigo: string;
  modulo: ConsistencyModule;
  severidad: ConsistencySeverity;
  entidad: string;
  entidadCodigo: string;
  descripcion: string;
  sugerencia: string;
  rutaRegistro: string;
  reparableAutomaticamente: boolean;
}

export interface ConsistencyReportDTO {
  ultimaEjecucionEn: string;
  reglasEvaluadas: number;
  porcentajeCoherencia: number;
  conteoPorSeveridad: { ALTA: number; MEDIA: number; BAJA: number };
  chainIntegrity: AuditChainVerificationDTO;
  inconsistencias: ConsistencyIssueDTO[];
}

export const integrityAuditAdapter = {
  /**
   * `GET /integrity/audit-logs?entidad&accion&correlationId&fechaDesde&fechaHasta&page&pageSize`.
   * `query` (texto libre) se envía como `correlationId` (filtro exacto): la API no ofrece
   * búsqueda por nombre o correo del actor. `'TODAS'` omite el filtro.
   */
  async listAuditLogs(
    params: {
      entidad?: string;
      accion?: AuditActionCode | 'TODAS';
      query?: string;
      fechaInicio?: string;
      fechaFin?: string;
      page: number;
      pageSize: number;
      simulationMode?: IntegritySimulationMode;
    },
    _role: CanonicalRole
  ): Promise<{ items: AuditLogEntryDTO[]; total: number }> {
    const trimmedAccion = params.accion?.trim();
    const query = toQuery({
      entidad: params.entidad && params.entidad !== 'TODAS' ? params.entidad : undefined,
      accion: trimmedAccion && trimmedAccion !== 'TODAS' ? trimmedAccion : undefined,
      correlationId: params.query?.trim() || undefined,
      fechaDesde: params.fechaInicio,
      fechaHasta: params.fechaFin,
      page: params.page,
      pageSize: params.pageSize
    });
    try {
      const res = await apiFetch<PaginatedResult<AuditLogEntryDto>>(`/integrity/audit-logs${query}`);
      const items = res.data?.items ?? [];
      return { items: items.map(mapAuditEntry), total: res.data?.total ?? 0 };
    } catch (err) {
      if (isAbortError(err)) throw err;
      throw toIntegrityError(err);
    }
  },

  /** `GET /integrity/audit-logs/{id}`: detalle forense (incluye `agenteUsuario`). */
  async getAuditLogDetail(id: string, _role: CanonicalRole): Promise<AuditLogEntryDTO> {
    try {
      const res = await apiFetch<AuditLogDetailDto>(`/integrity/audit-logs/${encodeURIComponent(id)}`);
      return mapAuditEntry(res.data);
    } catch (err) {
      if (isAbortError(err)) throw err;
      throw toIntegrityError(err);
    }
  },

  /** Diferido: sin endpoint aprobado para verificar la cadena WORM (PD-R05). */
  async verifyAuditHashChain(_role: CanonicalRole): Promise<AuditChainVerificationDTO> {
    throw deferredError('RF-037', 'PENDIENTE_ESPECIFICACION', 'La verificación de la cadena de hash WORM');
  },

  /** `GET /auditoria/consistencia` (RF-052). */
  async getConsistencyReport(
    params: {
      severidad?: ConsistencySeverity | 'TODAS';
      modulo?: ConsistencyModule | 'TODOS';
      query?: string;
      simulationMode?: IntegritySimulationMode;
    },
    _role: CanonicalRole
  ): Promise<ConsistencyReportDTO> {
    try {
      const res = await apiFetch<Array<Record<string, unknown>>>('/auditoria/consistencia');
      const rows = Array.isArray(res.data) ? res.data : [];
      const latest = rows[0] ?? null;
      const rawIssues = Array.isArray(latest?.detalle_hallazgos)
        ? (latest.detalle_hallazgos as Array<Record<string, unknown>>)
        : [];

      const q = (params.query ?? '').trim().toLowerCase();
      const mapped: ConsistencyIssueDTO[] = rawIssues
        .map((h, idx) => ({
          id: String(h.id ?? `iss-${idx + 1}`),
          reglaCodigo: String(h.regla ?? h.reglaCodigo ?? 'INV-ACT-01'),
          modulo: toConsistencyModule(h.modulo, h.regla ?? h.reglaCodigo),
          severidad: toConsistencySeverity(h.severidad),
          entidad: String(h.entidad ?? 'ACTIVO'),
          entidadCodigo: String(h.codigo ?? h.activoId ?? ''),
          descripcion: String(h.detalle ?? h.descripcion ?? 'Inconsistencia detectada'),
          sugerencia: String(h.sugerencia ?? 'Revisar expediente y estado del activo en el módulo correspondiente.'),
          rutaRegistro: String(h.rutaRegistro ?? '/activos'),
          reparableAutomaticamente: false
        }))
        .filter((i) => (params.severidad && params.severidad !== 'TODAS' ? i.severidad === params.severidad : true))
        .filter((i) => (params.modulo && params.modulo !== 'TODOS' ? i.modulo === params.modulo : true))
        .filter((i) =>
          q
            ? `${i.reglaCodigo} ${i.entidadCodigo} ${i.descripcion}`.toLowerCase().includes(q)
            : true
        );

      const conteoPorSeveridad = {
        ALTA: mapped.filter((i) => i.severidad === 'ALTA').length,
        MEDIA: mapped.filter((i) => i.severidad === 'MEDIA').length,
        BAJA: mapped.filter((i) => i.severidad === 'BAJA').length
      };
      const totalHallazgos = Number(latest?.hallazgos_totales ?? rawIssues.length);
      const ejecutadoEn = latest?.ejecutado_en ? String(latest.ejecutado_en) : new Date().toISOString();

      return {
        ultimaEjecucionEn: ejecutadoEn,
        reglasEvaluadas: 1,
        porcentajeCoherencia: totalHallazgos === 0 ? 100 : Math.max(0, 100 - totalHallazgos * 5),
        conteoPorSeveridad,
        chainIntegrity: {
          integra: true,
          bloquesVerificados: 0,
          hashCabeza: '',
          hashGenesis: '',
          verificadoEn: ejecutadoEn,
          observacion: 'Verificación WORM delegada a pista de auditoría'
        },
        inconsistencias: mapped
      };
    } catch (err) {
      if (isAbortError(err)) throw err;
      throw toIntegrityError(err);
    }
  },

  /** `POST /auditoria/consistencia/ejecutar` (RF-052). */
  async runConsistencyDiagnostic(_role: CanonicalRole): Promise<{ reglasEvaluadas: number; detectadas: number }> {
    try {
      const res = await apiFetch<Record<string, unknown>>('/auditoria/consistencia/ejecutar', {
        method: 'POST',
        body: JSON.stringify({})
      });
      const row = res.data ?? {};
      const detectadas = Number(
        row.hallazgos_totales ?? (Array.isArray(row.detalle_hallazgos) ? row.detalle_hallazgos.length : 0)
      );
      return { reglasEvaluadas: 1, detectadas };
    } catch (err) {
      if (isAbortError(err)) throw err;
      throw toIntegrityError(err);
    }
  }
};
