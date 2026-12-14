import type { AuditLogDetailDto, AuditLogEntryDto, PaginatedResult } from '@sgl-unsch/contracts';
import { NotFoundError, ValidationError, isUuid, parsePagination, type DbPort, type RequestContext } from '@sgl-unsch/core-kernel';
import { normalizeFilter, toDetailDto, toEntryDto, type AuditLogQuery } from '../domain/audit-log.ts';
import type { AuditLogRepository } from './ports.ts';

export interface IntegrityDeps {
  db: DbPort;
  audit: AuditLogRepository;
}

/** RF-037: consulta paginada de `auditoria_eventos` (misma forma que `IntegrityService.queryAuditLogs`). */
export async function queryAuditLogs(
  deps: IntegrityDeps,
  ctx: RequestContext,
  query: AuditLogQuery
): Promise<PaginatedResult<AuditLogEntryDto>> {
  const { page, pageSize } = parsePagination(query.page, query.pageSize);
  const filter = normalizeFilter(query, page, pageSize);
  const { items, total } = await deps.db.withTransaction(ctx, (tx) => deps.audit.findAuditLogs(tx, filter), { readOnly: true });
  return {
    items: items.map(toEntryDto),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize))
  };
}

export async function getAuditLog(deps: IntegrityDeps, ctx: RequestContext, id: string): Promise<AuditLogDetailDto> {
  if (!isUuid(id)) throw new ValidationError(['id debe ser un UUID válido']);
  const row = await deps.db.withTransaction(ctx, (tx) => deps.audit.findAuditLogById(tx, id), { readOnly: true });
  if (!row) throw new NotFoundError('AUDIT_LOG_NOT_FOUND', 'El evento de auditoría solicitado no existe');
  return toDetailDto(row);
}
