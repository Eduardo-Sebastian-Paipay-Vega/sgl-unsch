import { BadRequestException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { AuthenticatedSessionUser } from '../../common/decorators/current-user.decorator';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { AuditWriterService } from '../integrity/application/audit-writer.service';

@Injectable()
export class SupportR2Service {
  constructor(
    private readonly dbService: DatabaseService,
    private readonly auditWriter: AuditWriterService
  ) {}

  async recordConformity(
    actor: AuthenticatedSessionUser,
    incidenciaId: string,
    body: { conforme: boolean; observacion?: string }
  ) {
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const ticket = await trx
        .selectFrom('tickets_incidencia')
        .select(['id', 'estado', 'version'])
        .where('id', '=', incidenciaId)
        .executeTakeFirst();
      if (!ticket) throw new NotFoundException({ code: 'INCIDENT_NOT_FOUND', message: 'Incidencia no encontrada' });
      if (ticket.estado !== 'RESUELTA') {
        throw new UnprocessableEntityException({ code: 'ILLEGAL_STATE_TRANSITION', message: `La conformidad solo aplica en estado RESUELTA (actual: ${ticket.estado})` });
      }
      const conforme = body?.conforme !== false;
      const nextEstado = conforme ? 'CERRADA' : 'EN_ATENCION';
      const updated = await trx
        .updateTable('tickets_incidencia')
        .set({
          estado: nextEstado,
          fecha_cierre: conforme ? new Date() : null,
          version: ticket.version + 1
        })
        .where('id', '=', incidenciaId)
        .returningAll()
        .executeTakeFirstOrThrow();

      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: conforme ? 'INCIDENT_CONFORMITY_CLOSE' : 'INCIDENT_REOPEN',
        entidad: 'TICKET_INCIDENCIA',
        entidadId: incidenciaId,
        detalles: { conforme, observacion: body?.observacion ?? null }
      });
      return updated;
    });
  }

  async listMaintenanceAlerts(tenantId: string) {
    const [preventivosVencidos, calibracionesProximas] = await Promise.all([
      this.dbService.db
        .selectFrom('ordenes_mantenimiento_preventivo')
        .selectAll()
        .where('estado', 'in', ['PROGRAMADO', 'EN_EJECUCION'])
        .orderBy('fecha_programada', 'asc')
        .limit(50)
        .execute(),
      this.dbService.db
        .selectFrom('calibraciones_metrologia')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .orderBy('proxima_calibracion', 'asc')
        .limit(50)
        .execute()
    ]);
    return { preventivosVencidos, calibracionesProximas };
  }

  async attachMaintenanceParts(
    actor: AuthenticatedSessionUser,
    mantenimientoId: string,
    body: { repuestoId: string; cantidad: number; motivo?: string }
  ) {
    if (!body?.repuestoId || !(body?.cantidad > 0)) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'repuestoId y cantidad > 0 son obligatorios' });
    }
    return this.dispatchSparePart(actor, { repuestoId: body.repuestoId, mantenimientoId, cantidad: body.cantidad, motivo: body.motivo });
  }

  async listCalibrations(tenantId: string) {
    return this.dbService.db
      .selectFrom('calibraciones_metrologia')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('fecha_calibracion', 'desc')
      .execute();
  }

  async recordCalibration(
    actor: AuthenticatedSessionUser,
    activoId: string,
    body: {
      laboratorioCalibrador: string;
      patronReferencia: string;
      incertidumbre: string;
      fechaCalibracion: string;
      proximaCalibracion: string;
      resultado: 'CONFORME' | 'NO_CONFORME';
    }
  ) {
    if (!body?.laboratorioCalibrador?.trim() || !body?.patronReferencia?.trim() || !body?.incertidumbre?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Datos de calibración incompletos' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      return trx
        .insertInto('calibraciones_metrologia')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          activo_id: activoId,
          laboratorio_calibrador: body.laboratorioCalibrador.trim(),
          patron_referencia: body.patronReferencia.trim(),
          incertidumbre: body.incertidumbre.trim(),
          fecha_calibracion: body.fechaCalibracion || new Date().toISOString().slice(0, 10),
          proxima_calibracion: body.proximaCalibracion || new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 10),
          resultado: body.resultado || 'CONFORME',
          registrado_por_id: actor.id
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async issueCalibrationCertificate(
    actor: AuthenticatedSessionUser,
    body: { calibracionId: string; numeroCertificado: string; normaAplicada?: string; archivoObjectKey?: string; emitidoEn?: string }
  ) {
    if (!body?.calibracionId || !body?.numeroCertificado?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'calibracionId y numeroCertificado son obligatorios' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      return trx
        .insertInto('certificados_metrologia')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          calibracion_id: body.calibracionId,
          numero_certificado: body.numeroCertificado.trim(),
          norma_aplicada: body.normaAplicada?.trim() || 'ISO/IEC 17025',
          archivo_object_key: body.archivoObjectKey?.trim() ?? null,
          emitido_en: body.emitidoEn || new Date().toISOString().slice(0, 10)
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async listSpareParts(tenantId: string) {
    return this.dbService.db
      .selectFrom('repuestos_almacen')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('nombre', 'asc')
      .execute();
  }

  async dispatchSparePart(
    actor: AuthenticatedSessionUser,
    body: { repuestoId: string; mantenimientoId?: string; cantidad: number; motivo?: string }
  ) {
    if (!body?.repuestoId || !(body?.cantidad > 0)) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'repuestoId y cantidad > 0 son obligatorios' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const part = await trx.selectFrom('repuestos_almacen').selectAll().where('id', '=', body.repuestoId).executeTakeFirst();
      if (!part) throw new NotFoundException({ code: 'SPARE_PART_NOT_FOUND', message: 'Repuesto no encontrado' });
      if (part.stock_actual < body.cantidad) {
        throw new UnprocessableEntityException({ code: 'INSUFFICIENT_SPARE_STOCK', message: 'Stock insuficiente de repuesto' });
      }
      await trx
        .updateTable('repuestos_almacen')
        .set({ stock_actual: part.stock_actual - body.cantidad, version: part.version + 1 })
        .where('id', '=', part.id)
        .execute();
      return trx
        .insertInto('despachos_repuestos')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          repuesto_id: part.id,
          mantenimiento_id: body.mantenimientoId ?? null,
          cantidad: body.cantidad,
          despachado_por_id: actor.id,
          motivo: body.motivo?.trim() ?? null
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async listKnowledgeArticles(tenantId: string, q?: string) {
    let query = this.dbService.db
      .selectFrom('articulos_conocimiento')
      .selectAll()
      .where('tenant_id', '=', tenantId);
    if (q?.trim()) {
      query = query.where('titulo', 'ilike', `%${q.trim()}%`);
    }
    return query.orderBy('creado_en', 'desc').execute();
  }

  async createKnowledgeArticle(
    actor: AuthenticatedSessionUser,
    body: { titulo: string; categoriaFalla: string; sintomas: string; solucionPasos: string }
  ) {
    if (!body?.titulo?.trim() || !body?.categoriaFalla?.trim() || !body?.sintomas?.trim() || !body?.solucionPasos?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Todos los campos del artículo son obligatorios' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      return trx
        .insertInto('articulos_conocimiento')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          titulo: body.titulo.trim(),
          categoria_falla: body.categoriaFalla.trim(),
          sintomas: body.sintomas.trim(),
          solucion_pasos: body.solucionPasos.trim(),
          autor_id: actor.id
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }
}
