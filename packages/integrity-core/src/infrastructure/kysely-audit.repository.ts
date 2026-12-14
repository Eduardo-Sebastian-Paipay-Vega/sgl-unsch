import type { Kysely } from 'kysely';
import type { TransactionContext } from '@sgl-unsch/core-kernel';
import type { AuditLogRepository } from '../application/ports.ts';
import type { AuditLogFilter, AuditLogRow } from '../domain/audit-log.ts';

export interface IntegrityDatabase {
  auditoria_eventos: AuditLogRow & { agente_usuario: string | null };
}

/** Resuelve el `Kysely` ligado a la transacción abierta por el adaptador de `DbPort`. */
export type KyselyResolver = (tx: TransactionContext) => Kysely<IntegrityDatabase>;

/** Mismas consultas que `KyselyIntegrityRepository.findAuditLogs/findAuditLogById` de apps/api. */
export class KyselyAuditRepository implements AuditLogRepository {
  private readonly resolve: KyselyResolver;
  constructor(resolve: KyselyResolver) {
    this.resolve = resolve;
  }

  async findAuditLogs(tx: TransactionContext, filter: AuditLogFilter) {
    const db = this.resolve(tx);
    let base = db.selectFrom('auditoria_eventos');
    if (filter.usuarioId) base = base.where('usuario_id', '=', filter.usuarioId);
    if (filter.entidad) base = base.where('entidad', '=', filter.entidad);
    if (filter.accion) base = base.where('accion', '=', filter.accion);
    if (filter.correlationId) base = base.where('correlation_id', '=', filter.correlationId);
    if (filter.fechaDesde) base = base.where('fecha_evento', '>=', filter.fechaDesde);
    if (filter.fechaHasta) base = base.where('fecha_evento', '<=', filter.fechaHasta);

    const offset = (filter.page - 1) * filter.pageSize;
    const [items, countRow] = await Promise.all([
      base
        .select(['id', 'usuario_id', 'actor_sistema', 'accion', 'entidad', 'entidad_id', 'detalles', 'direccion_ip', 'correlation_id', 'fecha_evento'])
        .orderBy('fecha_evento', 'desc')
        .limit(filter.pageSize)
        .offset(offset)
        .execute(),
      base.select((eb) => eb.fn.countAll<string>().as('total')).executeTakeFirst()
    ]);
    return { items: items as AuditLogRow[], total: Number(countRow?.total ?? 0) };
  }

  async findAuditLogById(tx: TransactionContext, id: string) {
    return (await this.resolve(tx).selectFrom('auditoria_eventos').selectAll().where('id', '=', id).executeTakeFirst()) as
      | AuditLogRow
      | undefined;
  }
}
