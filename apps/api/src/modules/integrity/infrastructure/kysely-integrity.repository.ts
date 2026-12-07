import { Injectable } from '@nestjs/common';
import type { Transaction } from 'kysely';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import type { Database } from '../../../infrastructure/database/database.types';
import type { AuditRecordInput, DomainEventInput } from '../domain/integrity.types';

export interface AuditLogsFilter {
  fechaDesde?: string;
  fechaHasta?: string;
  usuarioId?: string;
  entidad?: string;
  accion?: string;
  correlationId?: string;
  page: number;
  pageSize: number;
}

@Injectable()
export class KyselyIntegrityRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async insertAudit(trx: Transaction<Database> | undefined, input: AuditRecordInput): Promise<void> {
    const db = trx ?? this.dbService.db;
    await db
      .insertInto('auditoria_eventos')
      .values({
        usuario_id: input.usuarioId ?? null,
        actor_sistema: input.actorSistema ?? null,
        accion: input.accion,
        entidad: input.entidad,
        entidad_id: input.entidadId ?? null,
        detalles: input.detalles,
        direccion_ip: input.direccionIp ?? null,
        agente_usuario: input.agenteUsuario ?? null,
        correlation_id: input.correlationId ?? null
      })
      .execute();
  }

  async insertDomainEvent(trx: Transaction<Database> | undefined, input: DomainEventInput): Promise<void> {
    const db = trx ?? this.dbService.db;
    const inserted = await db
      .insertInto('eventos_dominio')
      .values({
        entidad: input.entidad,
        entidad_id: input.entidadId,
        tipo_evento: input.tipoEvento,
        estado_previo: input.estadoPrevio ?? null,
        estado_nuevo: input.estadoNuevo ?? null,
        motivo: input.motivo ?? null,
        datos: input.datos ?? {},
        usuario_id: input.usuarioId ?? null,
        actor_sistema: input.actorSistema ?? null
      })
      .returning('id')
      .executeTakeFirst();

    if (inserted?.id) {
      await db
        .insertInto('outbox_despacho')
        .values({
          evento_id: inserted.id,
          topico: `sgl.${input.entidad.toLowerCase()}.${input.tipoEvento.toLowerCase()}`,
          estado: 'PENDIENTE'
        })
        .execute();
    }
  }

  async findAuditLogs(filter: AuditLogsFilter) {
    let base = this.dbService.db.selectFrom('auditoria_eventos');
    if (filter.usuarioId) base = base.where('usuario_id', '=', filter.usuarioId);
    if (filter.entidad) base = base.where('entidad', '=', filter.entidad);
    if (filter.accion) base = base.where('accion', '=', filter.accion);
    if (filter.correlationId) base = base.where('correlation_id', '=', filter.correlationId);
    if (filter.fechaDesde) base = base.where('fecha_evento', '>=', new Date(filter.fechaDesde));
    if (filter.fechaHasta) base = base.where('fecha_evento', '<=', new Date(filter.fechaHasta));

    const offset = (filter.page - 1) * filter.pageSize;
    const [items, countRow] = await Promise.all([
      base
        .select([
          'id',
          'usuario_id',
          'actor_sistema',
          'accion',
          'entidad',
          'entidad_id',
          'detalles',
          'direccion_ip',
          'correlation_id',
          'fecha_evento'
        ])
        .orderBy('fecha_evento', 'desc')
        .limit(filter.pageSize)
        .offset(offset)
        .execute(),
      base.select((eb) => eb.fn.countAll<string>().as('total')).executeTakeFirst()
    ]);

    return { items, total: Number(countRow?.total ?? 0) };
  }

  async findAuditLogById(id: string) {
    return this.dbService.db
      .selectFrom('auditoria_eventos')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
  }

  async findIdempotencyRecord(clave: string) {
    return this.dbService.db
      .selectFrom('idempotencia_operaciones')
      .selectAll()
      .where('clave', '=', clave)
      .executeTakeFirst();
  }

  async insertIdempotencyProcessing(
    trx: Transaction<Database>,
    input: { clave: string; usuarioId: string; operacion: string; hashPeticion: string; expiraEn: Date }
  ): Promise<void> {
    await trx
      .insertInto('idempotencia_operaciones')
      .values({
        clave: input.clave,
        usuario_id: input.usuarioId,
        operacion: input.operacion,
        hash_peticion: input.hashPeticion,
        estado: 'EN_PROCESO',
        codigo_respuesta: null,
        cuerpo_respuesta: null,
        expira_en: input.expiraEn
      })
      .execute();
  }

  async completeIdempotency(
    trx: Transaction<Database>,
    clave: string,
    statusCode: number,
    body: Record<string, unknown>
  ): Promise<void> {
    await trx
      .updateTable('idempotencia_operaciones')
      .set({
        estado: 'COMPLETADA',
        codigo_respuesta: statusCode,
        cuerpo_respuesta: body
      })
      .where('clave', '=', clave)
      .execute();
  }

  async claimPendingOutboxBatch(trx: Transaction<Database>, limit: number) {
    return trx
      .selectFrom('outbox_despacho as o')
      .innerJoin('eventos_dominio as e', 'e.id', 'o.evento_id')
      .select([
        'o.evento_id',
        'o.tenant_id',
        'o.topico',
        'o.intentos',
        'e.entidad',
        'e.entidad_id',
        'e.tipo_evento',
        'e.estado_previo',
        'e.estado_nuevo',
        'e.datos',
        'e.ocurrido_en'
      ])
      .where('o.estado', '=', 'PENDIENTE')
      .orderBy('o.creado_en', 'asc')
      .limit(limit)
      .forUpdate('o')
      .skipLocked()
      .execute();
  }

  async markOutboxPublished(trx: Transaction<Database>, eventoIds: string[]): Promise<void> {
    if (eventoIds.length === 0) return;
    await trx
      .updateTable('outbox_despacho')
      .set({ estado: 'PUBLICADO', publicado_en: new Date() })
      .where('evento_id', 'in', eventoIds)
      .execute();
  }

  async markOutboxFailed(
    trx: Transaction<Database>,
    eventoId: string,
    nextAttempts: number,
    errorMsg: string,
    maxAttempts = 5
  ): Promise<void> {
    await trx
      .updateTable('outbox_despacho')
      .set({
        intentos: nextAttempts,
        estado: nextAttempts >= maxAttempts ? 'FALLIDO' : 'PENDIENTE',
        ultimo_error: errorMsg.slice(0, 1000)
      })
      .where('evento_id', '=', eventoId)
      .execute();
  }
}
