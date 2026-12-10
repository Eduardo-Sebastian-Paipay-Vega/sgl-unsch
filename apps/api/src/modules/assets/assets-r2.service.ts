import { BadRequestException, ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { sql } from 'kysely';
import type { AuthenticatedSessionUser } from '../../common/decorators/current-user.decorator';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { AuditWriterService } from '../integrity/application/audit-writer.service';

export function resolveTenant(actor: AuthenticatedSessionUser): string {
  return actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001';
}

export interface RequestMeta {
  ip?: string;
  userAgent?: string;
  correlationId?: string;
}

@Injectable()
export class AssetsR2Service {
  constructor(
    private readonly dbService: DatabaseService,
    private readonly auditWriter: AuditWriterService
  ) {}

  async listBrands(tenantId: string) {
    return this.dbService.db
      .selectFrom('catalogo_marcas')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .where('esta_activo', '=', true)
      .orderBy('nombre', 'asc')
      .execute();
  }

  async listModels(tenantId: string, marcaId?: string) {
    let q = this.dbService.db
      .selectFrom('catalogo_modelos')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .where('esta_activo', '=', true);
    if (marcaId) q = q.where('marca_id', '=', marcaId);
    return q.orderBy('nombre', 'asc').execute();
  }

  async listTransfers(tenantId: string) {
    return this.dbService.db
      .selectFrom('traslados_activos')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('creado_en', 'desc')
      .limit(100)
      .execute();
  }

  async getTransferSlip(tenantId: string, id: string) {
    const row = await this.dbService.db
      .selectFrom('traslados_activos')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .where('id', '=', id)
      .executeTakeFirst();
    if (!row) throw new NotFoundException({ code: 'TRANSFER_NOT_FOUND', message: 'Traslado no encontrado' });
    return { papeleta: row, generadoEn: new Date().toISOString() };
  }

  async requestTransfer(
    actor: AuthenticatedSessionUser,
    body: { activoId: string; laboratorioDestinoId: string; motivo: string },
    meta: RequestMeta
  ) {
    if (!body?.activoId || !body?.laboratorioDestinoId || !body?.motivo?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'activoId, laboratorioDestinoId y motivo son obligatorios' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const asset = await trx
        .selectFrom('activos')
        .select(['id', 'laboratorio_id', 'disponibilidad', 'situacion_patrimonial'])
        .where('id', '=', body.activoId)
        .executeTakeFirst();
      if (!asset) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Activo no encontrado' });
      if (asset.situacion_patrimonial === 'DE_BAJA') {
        throw new UnprocessableEntityException({ code: 'ASSET_DECOMMISSIONED', message: 'Activo dado de baja (INV-ACT-01)' });
      }
      if (asset.disponibilidad !== 'DISPONIBLE') {
        throw new UnprocessableEntityException({ code: 'ASSET_NOT_AVAILABLE', message: 'El activo no está DISPONIBLE (INV-ACT-06)' });
      }
      const inAttention = await trx
        .selectFrom('tickets_incidencia')
        .select('id')
        .where('activo_id', '=', asset.id)
        .where('estado', '=', 'EN_ATENCION')
        .executeTakeFirst();
      if (inAttention) {
        throw new UnprocessableEntityException({ code: 'ASSET_UNDER_MAINTENANCE', message: 'El activo tiene una incidencia EN_ATENCION (INV-ACT-06)' });
      }
      if (asset.laboratorio_id === body.laboratorioDestinoId) {
        throw new BadRequestException({ code: 'SAME_LABORATORY', message: 'El laboratorio destino debe ser distinto al origen' });
      }

      const labs = await trx
        .selectFrom('laboratorios')
        .innerJoin('escuelas', 'escuelas.id', 'laboratorios.escuela_id')
        .select(['laboratorios.id as labId', 'escuelas.facultad_id as facultadId'])
        .where('laboratorios.id', 'in', [asset.laboratorio_id, body.laboratorioDestinoId])
        .execute();
      const originLab = labs.find((l) => l.labId === asset.laboratorio_id);
      const destLab = labs.find((l) => l.labId === body.laboratorioDestinoId);
      if (!destLab) throw new NotFoundException({ code: 'LAB_NOT_FOUND', message: 'Laboratorio destino no encontrado' });

      const crossFaculty = Boolean(originLab && originLab.facultadId !== destLab.facultadId);
      const estado = crossFaculty ? 'PENDIENTE_APROBACION' : 'PENDIENTE_RECEPCION';
      const codigoPapeleta = `TR-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

      const created = await trx
        .insertInto('traslados_activos')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          codigo_papeleta: codigoPapeleta,
          activo_id: asset.id,
          laboratorio_origen_id: asset.laboratorio_id,
          laboratorio_destino_id: body.laboratorioDestinoId,
          solicitado_por_id: actor.id,
          requiere_aprobacion_patrimonial: crossFaculty,
          motivo: body.motivo.trim(),
          estado
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      await trx
        .updateTable('activos')
        .set({ disponibilidad: 'EN_TRASLADO', version: sql`version + 1`, actualizado_en: new Date() })
        .where('id', '=', asset.id)
        .execute();

      await this.auditWriter.recordDomainEvent(trx, {
        entidad: 'ACTIVO',
        entidadId: asset.id,
        tipoEvento: 'SOLICITUD_TRASLADO',
        estadoPrevio: 'DISPONIBLE',
        estadoNuevo: 'EN_TRASLADO',
        motivo: body.motivo.trim(),
        usuarioId: actor.id
      });

      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'TRANSFER_REQUEST',
        entidad: 'TRASLADO',
        entidadId: created.id,
        detalles: { codigoPapeleta, crossFaculty, estado },
        direccionIp: meta.ip,
        agenteUsuario: meta.userAgent,
        correlationId: meta.correlationId
      });

      return created;
    });
  }

  async approveTransfer(actor: AuthenticatedSessionUser, id: string, body: { documentoAprobacion?: string }, meta: RequestMeta) {
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const row = await trx.selectFrom('traslados_activos').selectAll().where('id', '=', id).executeTakeFirst();
      if (!row) throw new NotFoundException({ code: 'TRANSFER_NOT_FOUND', message: 'Traslado no encontrado' });
      if (row.estado !== 'PENDIENTE_APROBACION') {
        throw new UnprocessableEntityException({ code: 'ILLEGAL_STATE_TRANSITION', message: `Estado actual ${row.estado} no permite aprobación` });
      }
      const updated = await trx
        .updateTable('traslados_activos')
        .set({
          estado: 'PENDIENTE_RECEPCION',
          aprobado_por_id: actor.id,
          documento_aprobacion: body?.documentoAprobacion ?? 'APROB-PATRIMONIO',
          version: row.version + 1,
          actualizado_en: new Date()
        })
        .where('id', '=', id)
        .returningAll()
        .executeTakeFirstOrThrow();
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'TRANSFER_APPROVE',
        entidad: 'TRASLADO',
        entidadId: id,
        detalles: { estado: 'PENDIENTE_RECEPCION' },
        direccionIp: meta.ip,
        correlationId: meta.correlationId
      });
      return updated;
    });
  }

  async receiveTransfer(actor: AuthenticatedSessionUser, id: string, meta: RequestMeta) {
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const row = await trx.selectFrom('traslados_activos').selectAll().where('id', '=', id).executeTakeFirst();
      if (!row) throw new NotFoundException({ code: 'TRANSFER_NOT_FOUND', message: 'Traslado no encontrado' });
      if (row.estado !== 'PENDIENTE_RECEPCION') {
        throw new UnprocessableEntityException({ code: 'ILLEGAL_STATE_TRANSITION', message: `Estado actual ${row.estado} no permite recepción` });
      }
      const updated = await trx
        .updateTable('traslados_activos')
        .set({ estado: 'APLICADO', recibido_por_id: actor.id, version: row.version + 1, actualizado_en: new Date() })
        .where('id', '=', id)
        .returningAll()
        .executeTakeFirstOrThrow();

      await trx
        .updateTable('activos')
        .set({ laboratorio_id: row.laboratorio_destino_id, disponibilidad: 'DISPONIBLE', version: sql`version + 1`, actualizado_en: new Date() })
        .where('id', '=', row.activo_id)
        .execute();

      await this.auditWriter.recordDomainEvent(trx, {
        entidad: 'ACTIVO',
        entidadId: row.activo_id,
        tipoEvento: 'TRASLADO_APLICADO',
        estadoPrevio: 'EN_TRASLADO',
        estadoNuevo: 'DISPONIBLE',
        usuarioId: actor.id,
        datos: { trasladoId: id, laboratorioDestinoId: row.laboratorio_destino_id }
      });

      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'TRANSFER_RECEIVE',
        entidad: 'TRASLADO',
        entidadId: id,
        detalles: { estado: 'APLICADO', laboratorioDestinoId: row.laboratorio_destino_id },
        direccionIp: meta.ip,
        correlationId: meta.correlationId
      });
      return updated;
    });
  }

  async cancelTransfer(actor: AuthenticatedSessionUser, id: string, meta: RequestMeta) {
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const row = await trx.selectFrom('traslados_activos').selectAll().where('id', '=', id).executeTakeFirst();
      if (!row) throw new NotFoundException({ code: 'TRANSFER_NOT_FOUND', message: 'Traslado no encontrado' });
      if (row.estado === 'APLICADO' || row.estado === 'CANCELADO') {
        throw new UnprocessableEntityException({ code: 'ILLEGAL_STATE_TRANSITION', message: `No se puede cancelar desde ${row.estado}` });
      }
      const updated = await trx
        .updateTable('traslados_activos')
        .set({ estado: 'CANCELADO', version: row.version + 1, actualizado_en: new Date() })
        .where('id', '=', id)
        .returningAll()
        .executeTakeFirstOrThrow();
      await trx
        .updateTable('activos')
        .set({ disponibilidad: 'DISPONIBLE', version: sql`version + 1`, actualizado_en: new Date() })
        .where('id', '=', row.activo_id)
        .execute();

      await this.auditWriter.recordDomainEvent(trx, {
        entidad: 'ACTIVO',
        entidadId: row.activo_id,
        tipoEvento: 'TRASLADO_CANCELADO',
        estadoPrevio: 'EN_TRASLADO',
        estadoNuevo: 'DISPONIBLE',
        usuarioId: actor.id
      });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'TRANSFER_CANCEL',
        entidad: 'TRASLADO',
        entidadId: id,
        detalles: { estado: 'CANCELADO' },
        direccionIp: meta.ip,
        correlationId: meta.correlationId
      });
      return updated;
    });
  }

  async listDecommissions(tenantId: string) {
    return this.dbService.db
      .selectFrom('bajas_patrimoniales')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('creado_en', 'desc')
      .limit(100)
      .execute();
  }

  async requestDecommission(actor: AuthenticatedSessionUser, activoId: string, body: { motivoSolicitud: string }, meta: RequestMeta) {
    if (!body?.motivoSolicitud?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'motivoSolicitud es obligatorio' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const asset = await trx.selectFrom('activos').select(['id', 'situacion_patrimonial']).where('id', '=', activoId).executeTakeFirst();
      if (!asset) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Activo no encontrado' });
      if (asset.situacion_patrimonial === 'DE_BAJA') {
        throw new UnprocessableEntityException({ code: 'ASSET_DECOMMISSIONED', message: 'El activo ya está DE_BAJA' });
      }
      if (asset.situacion_patrimonial === 'BAJA_EN_TRAMITE') {
        throw new ConflictException({ code: 'DECOMMISSION_ALREADY_OPEN', message: 'El activo ya tiene un expediente de baja en trámite' });
      }
      const codigoExpediente = `BAJ-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
      const created = await trx
        .insertInto('bajas_patrimoniales')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          codigo_expediente: codigoExpediente,
          activo_id: activoId,
          solicitado_por_id: actor.id,
          motivo_solicitud: body.motivoSolicitud.trim(),
          estado: 'SOLICITADA'
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      await trx
        .updateTable('activos')
        .set({ situacion_patrimonial: 'BAJA_EN_TRAMITE', version: sql`version + 1`, actualizado_en: new Date() })
        .where('id', '=', activoId)
        .execute();
      await this.auditWriter.recordDomainEvent(trx, {
        entidad: 'ACTIVO',
        entidadId: activoId,
        tipoEvento: 'SOLICITUD_BAJA',
        estadoPrevio: asset.situacion_patrimonial,
        estadoNuevo: 'BAJA_EN_TRAMITE',
        motivo: body.motivoSolicitud.trim(),
        usuarioId: actor.id
      });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'DECOMMISSION_REQUEST',
        entidad: 'BAJA_PATRIMONIAL',
        entidadId: created.id,
        detalles: { activoId, codigoExpediente },
        direccionIp: meta.ip,
        correlationId: meta.correlationId
      });
      return created;
    });
  }

  async recordDecommissionOpinion(
    actor: AuthenticatedSessionUser,
    activoId: string,
    body: { resultado: 'IRREPARABLE' | 'OBSOLETO' | 'REPARABLE'; observacion?: string },
    meta: RequestMeta
  ) {
    if (!body?.resultado) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'resultado técnico requerido' });
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const row = await trx
        .selectFrom('bajas_patrimoniales')
        .selectAll()
        .where('activo_id', '=', activoId)
        .where('estado', '=', 'SOLICITADA')
        .executeTakeFirst();
      if (!row) throw new NotFoundException({ code: 'DECOMMISSION_NOT_FOUND', message: 'No hay solicitud de baja pendiente para este activo' });

      const nextEstado = body.resultado === 'REPARABLE' ? 'DENEGADA' : 'DICTAMINADA';
      const updated = await trx
        .updateTable('bajas_patrimoniales')
        .set({
          dictamen_tecnico_por_id: actor.id,
          dictamen_resultado: body.resultado,
          dictamen_observacion: body.observacion ?? null,
          estado: nextEstado,
          version: row.version + 1,
          actualizado_en: new Date()
        })
        .where('id', '=', row.id)
        .returningAll()
        .executeTakeFirstOrThrow();

      if (nextEstado === 'DENEGADA') {
        await trx
          .updateTable('activos')
          .set({ situacion_patrimonial: 'ACTIVO', version: sql`version + 1`, actualizado_en: new Date() })
          .where('id', '=', activoId)
          .execute();
        await this.auditWriter.recordDomainEvent(trx, {
          entidad: 'ACTIVO',
          entidadId: activoId,
          tipoEvento: 'BAJA_DENEGADA',
          estadoPrevio: 'BAJA_EN_TRAMITE',
          estadoNuevo: 'ACTIVO',
          usuarioId: actor.id
        });
      }
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'DECOMMISSION_OPINION',
        entidad: 'BAJA_PATRIMONIAL',
        entidadId: row.id,
        detalles: { resultado: body.resultado, estado: nextEstado },
        direccionIp: meta.ip,
        correlationId: meta.correlationId
      });
      return updated;
    });
  }

  async authorizeDecommission(
    actor: AuthenticatedSessionUser,
    activoId: string,
    body: { resolucionNumero: string; aprobar: boolean },
    meta: RequestMeta
  ) {
    if (!body?.resolucionNumero?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'resolucionNumero es obligatorio' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const row = await trx
        .selectFrom('bajas_patrimoniales')
        .selectAll()
        .where('activo_id', '=', activoId)
        .where('estado', '=', 'DICTAMINADA')
        .executeTakeFirst();
      if (!row) throw new NotFoundException({ code: 'DECOMMISSION_NOT_FOUND', message: 'No hay baja dictaminada para autorizar' });

      const aprobar = body.aprobar !== false;
      const nextEstado = aprobar ? 'AUTORIZADA' : 'DENEGADA';
      const updated = await trx
        .updateTable('bajas_patrimoniales')
        .set({
          autorizado_por_id: actor.id,
          resolucion_numero: body.resolucionNumero.trim(),
          estado: nextEstado,
          version: row.version + 1,
          actualizado_en: new Date()
        })
        .where('id', '=', row.id)
        .returningAll()
        .executeTakeFirstOrThrow();

      await trx
        .updateTable('activos')
        .set({ situacion_patrimonial: aprobar ? 'DE_BAJA' : 'ACTIVO', version: sql`version + 1`, actualizado_en: new Date() })
        .where('id', '=', activoId)
        .execute();

      await this.auditWriter.recordDomainEvent(trx, {
        entidad: 'ACTIVO',
        entidadId: activoId,
        tipoEvento: aprobar ? 'BAJA_AUTORIZADA' : 'BAJA_DENEGADA',
        estadoPrevio: 'BAJA_EN_TRAMITE',
        estadoNuevo: aprobar ? 'DE_BAJA' : 'ACTIVO',
        usuarioId: actor.id,
        datos: { resolucionNumero: body.resolucionNumero.trim() }
      });

      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'DECOMMISSION_AUTHORIZE',
        entidad: 'BAJA_PATRIMONIAL',
        entidadId: row.id,
        detalles: { aprobar, resolucionNumero: body.resolucionNumero.trim() },
        direccionIp: meta.ip,
        correlationId: meta.correlationId
      });
      return updated;
    });
  }

  async listLoans(tenantId: string) {
    return this.dbService.db
      .selectFrom('prestamos_activos')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('creado_en', 'desc')
      .limit(100)
      .execute();
  }

  async createLoan(
    actor: AuthenticatedSessionUser,
    body: { activoId: string; laboratorioId: string; solicitanteNombre: string; solicitanteDocumento: string; fechaDevolucionEstimada: string },
    meta: RequestMeta
  ) {
    if (!body?.activoId || !body?.laboratorioId || !body?.solicitanteNombre?.trim() || !body?.solicitanteDocumento?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Datos de préstamo incompletos' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const asset = await trx.selectFrom('activos').select(['id', 'disponibilidad', 'situacion_patrimonial']).where('id', '=', body.activoId).executeTakeFirst();
      if (!asset) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Activo no encontrado' });
      if (asset.situacion_patrimonial === 'DE_BAJA' || asset.disponibilidad !== 'DISPONIBLE') {
        throw new UnprocessableEntityException({ code: 'ASSET_NOT_AVAILABLE', message: 'Activo no disponible para préstamo' });
      }
      const inAttention = await trx
        .selectFrom('tickets_incidencia')
        .select('id')
        .where('activo_id', '=', body.activoId)
        .where('estado', '=', 'EN_ATENCION')
        .executeTakeFirst();
      if (inAttention) {
        throw new UnprocessableEntityException({ code: 'ASSET_UNDER_MAINTENANCE', message: 'El activo tiene una incidencia EN_ATENCION (INV-ACT-06)' });
      }
      const created = await trx
        .insertInto('prestamos_activos')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          activo_id: body.activoId,
          laboratorio_id: body.laboratorioId,
          responsable_entrega_id: actor.id,
          solicitante_nombre: body.solicitanteNombre.trim(),
          solicitante_documento: body.solicitanteDocumento.trim(),
          fecha_devolucion_estimada: new Date(body.fechaDevolucionEstimada || Date.now() + 86_400_000),
          estado: 'VIGENTE'
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      await trx
        .updateTable('activos')
        .set({ disponibilidad: 'PRESTADO', version: sql`version + 1`, actualizado_en: new Date() })
        .where('id', '=', body.activoId)
        .execute();
      await this.auditWriter.recordDomainEvent(trx, {
        entidad: 'ACTIVO',
        entidadId: body.activoId,
        tipoEvento: 'PRESTAMO_OTORGADO',
        estadoPrevio: 'DISPONIBLE',
        estadoNuevo: 'PRESTADO',
        usuarioId: actor.id
      });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'LOAN_CREATE',
        entidad: 'PRESTAMO_ACTIVO',
        entidadId: created.id,
        detalles: { activoId: body.activoId },
        direccionIp: meta.ip,
        correlationId: meta.correlationId
      });
      return created;
    });
  }

  async returnLoan(actor: AuthenticatedSessionUser, id: string, body: { observaciones?: string }, meta: RequestMeta) {
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const loan = await trx.selectFrom('prestamos_activos').selectAll().where('id', '=', id).executeTakeFirst();
      if (!loan) throw new NotFoundException({ code: 'LOAN_NOT_FOUND', message: 'Préstamo no encontrado' });
      if (loan.estado === 'DEVUELTO') throw new ConflictException({ code: 'ALREADY_RETURNED', message: 'El préstamo ya fue devuelto' });

      const updated = await trx
        .updateTable('prestamos_activos')
        .set({
          estado: 'DEVUELTO',
          fecha_devolucion_real: new Date(),
          observaciones_devolucion: body?.observaciones ?? null,
          version: loan.version + 1,
          actualizado_en: new Date()
        })
        .where('id', '=', id)
        .returningAll()
        .executeTakeFirstOrThrow();
      await trx
        .updateTable('activos')
        .set({ disponibilidad: 'DISPONIBLE', version: sql`version + 1`, actualizado_en: new Date() })
        .where('id', '=', loan.activo_id)
        .execute();
      await this.auditWriter.recordDomainEvent(trx, {
        entidad: 'ACTIVO',
        entidadId: loan.activo_id,
        tipoEvento: 'PRESTAMO_DEVUELTO',
        estadoPrevio: 'PRESTADO',
        estadoNuevo: 'DISPONIBLE',
        usuarioId: actor.id
      });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'LOAN_RETURN',
        entidad: 'PRESTAMO_ACTIVO',
        entidadId: id,
        detalles: { activoId: loan.activo_id },
        direccionIp: meta.ip,
        correlationId: meta.correlationId
      });
      return updated;
    });
  }

  async listComponents(tenantId: string, activoId: string) {
    return this.dbService.db
      .selectFrom('componentes_activo')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .where('activo_id', '=', activoId)
      .orderBy('creado_en', 'desc')
      .execute();
  }

  async addComponent(
    actor: AuthenticatedSessionUser,
    activoId: string,
    body: { tipoComponente: string; marca: string; modelo: string; numeroSerie?: string; capacidad?: string }
  ) {
    if (!body?.tipoComponente?.trim() || !body?.marca?.trim() || !body?.modelo?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'tipoComponente, marca y modelo son obligatorios' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      return trx
        .insertInto('componentes_activo')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          activo_id: activoId,
          tipo_componente: body.tipoComponente.trim(),
          marca: body.marca.trim(),
          modelo: body.modelo.trim(),
          numero_serie: body.numeroSerie?.trim() ?? null,
          capacidad: body.capacidad?.trim() ?? null
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async getDigitalPassport(tenantId: string, activoId: string) {
    const asset = await this.dbService.withTenant(tenantId, (trx) =>
      trx.selectFrom('activos').selectAll().where('id', '=', activoId).executeTakeFirst()
    );
    if (!asset) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Activo no encontrado' });

    const [componentes, eventos, garantias, calibraciones] = await Promise.all([
      this.dbService.db.selectFrom('componentes_activo').selectAll().where('activo_id', '=', activoId).execute(),
      this.dbService.db
        .selectFrom('eventos_dominio')
        .selectAll()
        .where('entidad', '=', 'ACTIVO')
        .where('entidad_id', '=', activoId)
        .orderBy('ocurrido_en', 'desc')
        .limit(50)
        .execute(),
      this.dbService.db.selectFrom('garantias_contratos').selectAll().where('activo_id', '=', activoId).execute(),
      this.dbService.db.selectFrom('calibraciones_metrologia').selectAll().where('activo_id', '=', activoId).execute()
    ]);

    return { activo: asset, componentes, eventos, garantias, calibraciones };
  }

  async createStation(
    actor: AuthenticatedSessionUser,
    laboratorioId: string,
    body: { codigoPuesto: string; etiqueta?: string; coordenadaX2d?: number; coordenadaY2d?: number }
  ) {
    if (!body?.codigoPuesto?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'codigoPuesto es obligatorio' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      return trx
        .insertInto('puestos_trabajo')
        .values({
          laboratorio_id: laboratorioId,
          codigo_puesto: body.codigoPuesto.trim(),
          etiqueta: body.etiqueta?.trim() ?? body.codigoPuesto.trim(),
          coordenada_x_2d: body.coordenadaX2d ?? 0,
          coordenada_y_2d: body.coordenadaY2d ?? 0,
          condicion: 'HABILITADO'
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async updateStationComponents(actor: AuthenticatedSessionUser, puestoId: string, body: { activosIds: string[] }) {
    if (!Array.isArray(body?.activosIds)) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'activosIds debe ser un arreglo' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const station = await trx.selectFrom('puestos_trabajo').select(['id', 'laboratorio_id']).where('id', '=', puestoId).executeTakeFirst();
      if (!station) throw new NotFoundException({ code: 'STATION_NOT_FOUND', message: 'Estación de trabajo no encontrada' });

      if (body.activosIds.length > 0) {
        await trx
          .updateTable('activos')
          .set({ puesto_id: puestoId, laboratorio_id: station.laboratorio_id })
          .where('id', 'in', body.activosIds)
          .execute();
      }
      return { puestoId, activosAsignados: body.activosIds.length };
    });
  }

  async listWarranties(tenantId: string) {
    return this.dbService.db
      .selectFrom('garantias_contratos')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('fecha_fin', 'asc')
      .execute();
  }

  async addWarranty(
    actor: AuthenticatedSessionUser,
    activoId: string,
    body: { proveedor: string; numeroContrato: string; fechaInicio: string; fechaFin: string; cobertura: string }
  ) {
    if (!body?.proveedor?.trim() || !body?.numeroContrato?.trim() || !body?.fechaInicio || !body?.fechaFin) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'proveedor, numeroContrato, fechaInicio y fechaFin son obligatorios' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      return trx
        .insertInto('garantias_contratos')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          activo_id: activoId,
          proveedor: body.proveedor.trim(),
          numero_contrato: body.numeroContrato.trim(),
          fecha_inicio: body.fechaInicio,
          fecha_fin: body.fechaFin,
          cobertura: body.cobertura?.trim() || 'Cobertura estándar'
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async listLicenses(tenantId: string) {
    return this.dbService.db
      .selectFrom('licencias_software')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('nombre_software', 'asc')
      .execute();
  }

  async assignLicense(actor: AuthenticatedSessionUser, licenciaId: string, body: { activoId: string }) {
    if (!body?.activoId) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'activoId es obligatorio' });
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const lic = await trx.selectFrom('licencias_software').selectAll().where('id', '=', licenciaId).executeTakeFirst();
      if (!lic) throw new NotFoundException({ code: 'LICENSE_NOT_FOUND', message: 'Licencia no encontrada' });
      const existing = await trx
        .selectFrom('asignaciones_licencia')
        .select('id')
        .where('licencia_id', '=', licenciaId)
        .where('activo_id', '=', body.activoId)
        .executeTakeFirst();
      if (existing) {
        throw new ConflictException({ code: 'LICENSE_ALREADY_ASSIGNED', message: 'La licencia ya está asignada a este activo' });
      }
      if (lic.cupos_asignados >= lic.cupos_totales) {
        throw new UnprocessableEntityException({ code: 'NO_AVAILABLE_SEATS', message: 'Sin cupos disponibles en la licencia' });
      }
      const created = await trx
        .insertInto('asignaciones_licencia')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          licencia_id: licenciaId,
          activo_id: body.activoId,
          asignado_por_id: actor.id
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      await trx
        .updateTable('licencias_software')
        .set({ cupos_asignados: lic.cupos_asignados + 1, version: lic.version + 1 })
        .where('id', '=', licenciaId)
        .execute();
      return created;
    });
  }

  async listInventorySessions(tenantId: string) {
    return this.dbService.db
      .selectFrom('jornadas_inventario')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('creado_en', 'desc')
      .execute();
  }

  async createInventorySession(actor: AuthenticatedSessionUser, body: { laboratorioId: string; titulo: string }) {
    if (!body?.laboratorioId || !body?.titulo?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'laboratorioId y titulo son obligatorios' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      return trx
        .insertInto('jornadas_inventario')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          laboratorio_id: body.laboratorioId,
          responsable_id: actor.id,
          titulo: body.titulo.trim(),
          estado: 'ABIERTA'
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async scanInventoryAsset(
    actor: AuthenticatedSessionUser,
    jornadaId: string,
    body: { activoId: string; estadoHallazgo: string; observacion?: string }
  ) {
    if (!body?.activoId || !body?.estadoHallazgo?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'activoId y estadoHallazgo son obligatorios' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const existing = await trx
        .selectFrom('escaneos_inventario')
        .selectAll()
        .where('jornada_id', '=', jornadaId)
        .where('activo_id', '=', body.activoId)
        .executeTakeFirst();
      if (existing) {
        return { ...existing, duplicado: true };
      }
      const scan = await trx
        .insertInto('escaneos_inventario')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          jornada_id: jornadaId,
          activo_id: body.activoId,
          escaneado_por_id: actor.id,
          estado_hallazgo: body.estadoHallazgo.trim(),
          observacion: body.observacion?.trim() ?? null
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      await trx
        .updateTable('jornadas_inventario')
        .set({ total_escaneados: sql`total_escaneados + 1` })
        .where('id', '=', jornadaId)
        .execute();
      return { ...scan, duplicado: false };
    });
  }

  async getOfflinePackage(tenantId: string, labId: string) {
    const [lab, activos] = await this.dbService.withTenant(tenantId, (trx) =>
      Promise.all([
        trx.selectFrom('laboratorios').selectAll().where('id', '=', labId).executeTakeFirst(),
        trx.selectFrom('activos').selectAll().where('laboratorio_id', '=', labId).execute()
      ])
    );
    if (!lab) throw new NotFoundException({ code: 'LAB_NOT_FOUND', message: 'Laboratorio no encontrado' });
    return {
      laboratorio: lab,
      activos,
      generadoEn: new Date().toISOString()
    };
  }

  async syncOfflineBatch(
    actor: AuthenticatedSessionUser,
    body: {
      jornadaId?: string;
      jornada_id?: string;
      escaneos?: Array<{ activoId: string; estadoHallazgo: string; observacion?: string }>;
      lecturas?: Array<{
        activo_id?: string;
        codigo_escaneado: string;
        estado_local?: string;
        observacion?: string;
        idempotency_key: string;
      }>;
    }
  ) {
    const jornadaId = body?.jornadaId ?? body?.jornada_id;
    const rawItems = Array.isArray(body?.escaneos)
      ? body.escaneos.map((e, idx) => ({
          key: e.activoId || String(idx),
          activoId: e.activoId,
          estadoHallazgo: e.estadoHallazgo || 'ENCONTRADO',
          observacion: e.observacion ?? null
        }))
      : Array.isArray(body?.lecturas)
        ? body.lecturas.map((l) => ({
            key: l.idempotency_key || `${jornadaId}:${l.codigo_escaneado}`,
            activoId: l.activo_id ?? l.codigo_escaneado,
            estadoHallazgo: l.estado_local || 'ENCONTRADO',
            observacion: l.observacion ?? null
          }))
        : null;
    if (!jornadaId || !rawItems) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'jornadaId y escaneos[] (o lecturas[]) son obligatorios' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      const aceptadas: string[] = [];
      const duplicadas: string[] = [];
      for (const item of rawItems) {
        const existing = await trx
          .selectFrom('escaneos_inventario')
          .select('id')
          .where('jornada_id', '=', jornadaId)
          .where('activo_id', '=', item.activoId)
          .executeTakeFirst();
        if (existing) {
          duplicadas.push(item.key);
          continue;
        }
        await trx
          .insertInto('escaneos_inventario')
          .values({
            tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
            jornada_id: jornadaId,
            activo_id: item.activoId,
            escaneado_por_id: actor.id,
            estado_hallazgo: item.estadoHallazgo,
            observacion: item.observacion
          })
          .execute();
        aceptadas.push(item.key);
      }
      if (aceptadas.length > 0) {
        await trx
          .updateTable('jornadas_inventario')
          .set({ total_escaneados: sql`total_escaneados + ${aceptadas.length}` })
          .where('id', '=', jornadaId)
          .execute();
      }
      return {
        jornadaId,
        jornada_id: jornadaId,
        procesados: aceptadas.length + duplicadas.length,
        aceptadas,
        duplicadas,
        sincronizado_en: new Date().toISOString()
      };
    });
  }

  async listTopology(tenantId: string) {
    return this.dbService.db
      .selectFrom('topologia_dependencias')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('creado_en', 'desc')
      .execute();
  }

  async addTopology(
    actor: AuthenticatedSessionUser,
    body: { activoOrigenId: string; activoDestinoId: string; tipoDependencia: string; descripcion?: string }
  ) {
    if (!body?.activoOrigenId || !body?.activoDestinoId || !body?.tipoDependencia?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'activoOrigenId, activoDestinoId y tipoDependencia son obligatorios' });
    }
    if (body.activoOrigenId === body.activoDestinoId) {
      throw new BadRequestException({ code: 'SELF_DEPENDENCY', message: 'Un activo no puede depender de sí mismo' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      return trx
        .insertInto('topologia_dependencias')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          activo_origen_id: body.activoOrigenId,
          activo_destino_id: body.activoDestinoId,
          tipo_dependencia: body.tipoDependencia.trim(),
          descripcion: body.descripcion?.trim() ?? null
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async listHazardousWaste(tenantId: string) {
    return this.dbService.db
      .selectFrom('residuos_peligrosos')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('creado_en', 'desc')
      .execute();
  }

  async registerHazardousWaste(
    actor: AuthenticatedSessionUser,
    body: {
      laboratorioId: string;
      tipoResiduo: 'RESPEL' | 'RAEE' | 'BIOPELIGROSO';
      descripcion: string;
      cantidadKg: number;
      manifiestoCodigo?: string;
      operadorDisposicion?: string;
    }
  ) {
    if (!body?.laboratorioId || !body?.tipoResiduo || !body?.descripcion?.trim() || !(body?.cantidadKg > 0)) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Datos de residuo inválidos' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      return trx
        .insertInto('residuos_peligrosos')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          laboratorio_id: body.laboratorioId,
          tipo_residuo: body.tipoResiduo,
          descripcion: body.descripcion.trim(),
          cantidad_kg: body.cantidadKg,
          manifiesto_codigo: body.manifiestoCodigo?.trim() ?? null,
          operador_disposicion: body.operadorDisposicion?.trim() ?? null,
          registrado_por_id: actor.id
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async listSampleCustody(tenantId: string) {
    return this.dbService.db
      .selectFrom('muestras_custodia')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('creado_en', 'desc')
      .execute();
  }

  async registerSampleCustody(
    actor: AuthenticatedSessionUser,
    body: { codigoMuestra: string; laboratorioId: string; descripcion: string }
  ) {
    if (!body?.codigoMuestra?.trim() || !body?.laboratorioId || !body?.descripcion?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'codigoMuestra, laboratorioId y descripcion son obligatorios' });
    }
    return this.dbService.withTenant((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), async (trx) => {
      return trx
        .insertInto('muestras_custodia')
        .values({
          tenant_id: (actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'),
          codigo_muestra: body.codigoMuestra.trim(),
          laboratorio_id: body.laboratorioId,
          descripcion: body.descripcion.trim(),
          custodio_actual_id: actor.id,
          historial_cadena: [{ custodioId: actor.id, fecha: new Date().toISOString(), accion: 'INGRESO' }]
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }
}
