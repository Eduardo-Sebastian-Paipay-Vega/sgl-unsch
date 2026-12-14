import type { TransactionContext } from '@sgl-unsch/core-kernel';
import type { AuditLogFilter, AuditLogRow } from '../domain/audit-log.ts';

export interface AuditLogRepository {
  findAuditLogs(tx: TransactionContext, filter: AuditLogFilter): Promise<{ items: AuditLogRow[]; total: number }>;
  findAuditLogById(tx: TransactionContext, id: string): Promise<AuditLogRow | undefined>;
}
