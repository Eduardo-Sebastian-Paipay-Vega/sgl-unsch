import type { AuditLogDetailDto, AuditLogEntryDto } from '@sgl-unsch/contracts';
import { ValidationError } from '@sgl-unsch/core-kernel';

/** Fila de `auditoria_eventos` tal como la entrega el repositorio. */
export interface AuditLogRow {
  id: string;
  usuario_id: string | null;
  actor_sistema: string | null;
  accion: string;
  entidad: string;
  entidad_id: string | null;
  detalles: Record<string, unknown>;
  direccion_ip: string | null;
  agente_usuario?: string | null;
  correlation_id: string | null;
  fecha_evento: Date | string;
}

export interface AuditLogQuery {
  usuarioId?: string;
  entidad?: string;
  accion?: string;
  correlationId?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  page?: unknown;
  pageSize?: unknown;
}

export interface AuditLogFilter {
  usuarioId?: string;
  entidad?: string;
  accion?: string;
  correlationId?: string;
  fechaDesde?: Date;
  fechaHasta?: Date;
  page: number;
  pageSize: number;
}

const toIso = (v: Date | string): string => (v instanceof Date ? v.toISOString() : String(v));

export function toEntryDto(row: AuditLogRow): AuditLogEntryDto {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    actorSistema: row.actor_sistema,
    accion: row.accion,
    entidad: row.entidad,
    entidadId: row.entidad_id,
    detalles: row.detalles,
    direccionIp: row.direccion_ip,
    correlationId: row.correlation_id,
    fechaEvento: toIso(row.fecha_evento)
  };
}

export function toDetailDto(row: AuditLogRow): AuditLogDetailDto {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    actorSistema: row.actor_sistema,
    accion: row.accion,
    entidad: row.entidad,
    entidadId: row.entidad_id,
    detalles: row.detalles,
    direccionIp: row.direccion_ip,
    agenteUsuario: row.agente_usuario ?? null,
    correlationId: row.correlation_id,
    fechaEvento: toIso(row.fecha_evento)
  };
}

function parseDate(label: string, value: string | undefined): Date | undefined {
  if (value === undefined || value === '') return undefined;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new ValidationError([`${label} debe ser una fecha válida`]);
  return d;
}

const clean = (v: string | undefined): string | undefined => (v === undefined || v === '' ? undefined : v);

/** Normaliza filtros; una fecha inválida es 400 (NestJS la dejaba llegar a PostgreSQL como 500). */
export function normalizeFilter(query: AuditLogQuery, page: number, pageSize: number): AuditLogFilter {
  const fechaDesde = parseDate('fechaDesde', query.fechaDesde);
  const fechaHasta = parseDate('fechaHasta', query.fechaHasta);
  return {
    usuarioId: clean(query.usuarioId),
    entidad: clean(query.entidad),
    accion: clean(query.accion),
    correlationId: clean(query.correlationId),
    fechaDesde,
    fechaHasta,
    page,
    pageSize
  };
}
