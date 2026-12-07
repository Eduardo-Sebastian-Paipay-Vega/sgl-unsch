import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuditLogDetailDto, AuditLogEntryDto, PaginatedResult } from '@sgl-unsch/contracts';
import { parsePagination } from '../../common/http/pagination';
import { KyselyIntegrityRepository } from './infrastructure/kysely-integrity.repository';
import { IdempotencyService } from './application/idempotency.service';

export interface AuditLogQueryDto {
  usuarioId?: string;
  entidad?: string;
  accion?: string;
  correlationId?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  page?: number;
  pageSize?: number;
}

@Injectable()
export class IntegrityService {
  constructor(
    private readonly repo: KyselyIntegrityRepository,
    private readonly idempotency: IdempotencyService
  ) {}

  async queryAuditLogs(query: AuditLogQueryDto): Promise<PaginatedResult<AuditLogEntryDto>> {
    const { page, pageSize } = parsePagination(query.page, query.pageSize);
    const { items, total } = await this.repo.findAuditLogs({
      usuarioId: query.usuarioId,
      entidad: query.entidad,
      accion: query.accion,
      correlationId: query.correlationId,
      fechaDesde: query.fechaDesde,
      fechaHasta: query.fechaHasta,
      page,
      pageSize
    });

    return {
      items: items.map((row) => ({
        id: row.id,
        usuarioId: row.usuario_id,
        actorSistema: row.actor_sistema,
        accion: row.accion,
        entidad: row.entidad,
        entidadId: row.entidad_id,
        detalles: row.detalles,
        direccionIp: row.direccion_ip,
        correlationId: row.correlation_id,
        fechaEvento: row.fecha_evento instanceof Date ? row.fecha_evento.toISOString() : String(row.fecha_evento)
      })),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize))
    };
  }

  async getAuditLogById(id: string): Promise<AuditLogDetailDto> {
    const row = await this.repo.findAuditLogById(id);
    if (!row) {
      throw new NotFoundException({
        code: 'AUDIT_LOG_NOT_FOUND',
        message: 'El evento de auditoría solicitado no existe'
      });
    }
    return {
      id: row.id,
      usuarioId: row.usuario_id,
      actorSistema: row.actor_sistema,
      accion: row.accion,
      entidad: row.entidad,
      entidadId: row.entidad_id,
      detalles: row.detalles,
      direccionIp: row.direccion_ip,
      agenteUsuario: row.agente_usuario,
      correlationId: row.correlation_id,
      fechaEvento: row.fecha_evento instanceof Date ? row.fecha_evento.toISOString() : String(row.fecha_evento)
    };
  }

  async validateIdempotencyKey(key: string): Promise<boolean> {
    const check = await this.idempotency.checkRedis('system', 'probe', key, {});
    return !check.hit;
  }
}
