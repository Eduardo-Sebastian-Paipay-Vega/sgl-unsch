import { createHash } from 'node:crypto';
import {
  Injectable,
  NotFoundException,
  PreconditionFailedException,
  UnprocessableEntityException
} from '@nestjs/common';
import {
  AssetTechnicalCondition,
  FailureCategory,
  IncidentPriority,
  IncidentStatus,
  KitLoanStatus,
  MaintenanceOutcome,
  PreventiveOrderStatus,
  UserRole,
  type IncidentSummaryDto,
  type LoanKitDto,
  type PaginatedResult,
  type PreventiveOrderDto
} from '@sgl-unsch/contracts';
import type { AuthenticatedSessionUser } from '../../common/decorators/current-user.decorator';
import { toDateOnly } from '../../common/http/date-only';
import { parsePagination } from '../../common/http/pagination';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { AssetsService } from '../assets/assets.service';
import { AuditWriterService } from '../integrity/application/audit-writer.service';
import { IdempotencyService } from '../integrity/application/idempotency.service';
import { assertValidIncidentTransition, computeTriagePriority } from './domain/support.policies';
import { KyselySupportRepository } from './infrastructure/kysely-support.repository';
import type {
  CorrectiveMaintenanceBodyDto,
  CreateIncidentBodyDto,
  DispatchKitLoanBodyDto,
  ExecutePreventiveBodyDto,
  GuidedQrReportBodyDto,
  InspectSstDeviceBodyDto,
  PublicQrIncidentBodyDto,
  RecordDiagnosticBodyDto,
  ReturnKitLoanBodyDto,
  SchedulePreventiveBodyDto,
  TransitionIncidentBodyDto,
  VerifyEppBodyDto
} from './presentation/support.dtos';

@Injectable()
export class SupportService {
  constructor(
    private readonly dbService: DatabaseService,
    private readonly repo: KyselySupportRepository,
    private readonly assetsService: AssetsService,
    private readonly auditWriter: AuditWriterService,
    private readonly idempotency: IdempotencyService
  ) {}

  async listIncidents(
    actor: AuthenticatedSessionUser,
    query: { laboratorioId?: string; estado?: string; prioridad?: string; page?: number; pageSize?: number }
  ): Promise<PaginatedResult<IncidentSummaryDto>> {
    const { page, pageSize } = parsePagination(query.page, query.pageSize);
    const isAdmin = actor.roles.includes(UserRole.ADMIN);

    const { items, total } = await this.repo.listIncidents({
      allowedLabIds: isAdmin ? undefined : (actor.scope.laboratorioIds ?? []),
      laboratorioId: query.laboratorioId,
      estado: query.estado,
      prioridad: query.prioridad,
      page,
      pageSize
    });

    return {
      items: items.map((r) => this.toIncidentDto(r)),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize))
    };
  }

  async getIncidentDetails(id: string) {
    const { ticket, diagnostics, correctives } = await this.repo.findIncidentDetails(id);
    if (!ticket) throw new NotFoundException({ code: 'INCIDENT_NOT_FOUND', message: 'Incidencia no encontrada' });
    return {
      ...this.toIncidentDto(ticket),
      diagnosticos: diagnostics,
      mantenimientosCorrectivos: correctives
    };
  }

  async createIncident(
    actor: AuthenticatedSessionUser,
    dto: CreateIncidentBodyDto | GuidedQrReportBodyDto,
    options: { isGuidedQr?: boolean; idempotencyKey?: string } = {}
  ): Promise<IncidentSummaryDto> {
    const asset = await this.assetsService.getAssetById(dto.activoId);
    if (asset.situacionPatrimonial === 'DE_BAJA') {
      throw new UnprocessableEntityException({
        code: 'ASSET_DECOMMISSIONED',
        message: 'No se puede registrar incidencia sobre un activo DE_BAJA'
      });
    }

    const severidad = dto.severidadReportada ?? IncidentPriority.MEDIA;
    const afectaPractica = dto.afectaPracticaEnCurso ?? false;
    const prioridad = computeTriagePriority(severidad, afectaPractica);
    const guided = options.isGuidedQr ? (dto as GuidedQrReportBodyDto) : undefined;

    const { body } = await this.dbService.transaction(async (trx) =>
      this.idempotency.executeDurable(
        trx,
        {
          key: options.idempotencyKey,
          usuarioId: actor.id,
          operacion: options.isGuidedQr ? 'CREATE_GUIDED_INCIDENT' : 'CREATE_INCIDENT',
          payload: dto
        },
        async () => {
          const codigoTicket = await this.repo.nextTicketCode(trx);
          const created = await this.repo.insertIncident(trx, {
            codigoTicket,
            activoId: asset.id,
            laboratorioId: asset.laboratorioId,
            reportadoPorId: actor.id,
            tituloFalla: dto.tituloFalla.trim(),
            descripcion: dto.descripcion.trim(),
            categoriaFalla: dto.categoriaFalla ?? FailureCategory.HARDWARE,
            severidadReportada: severidad,
            prioridad,
            afectaPracticaEnCurso: afectaPractica,
            informanteExterno: guided?.informanteExterno ?? null,
            respuestasArbolQr: guided?.respuestasArbolQr ?? null,
            evidenciaFotograficaUrl: dto.evidenciaFotograficaUrl ?? null
          });

          await this.assetsService.transitionTechnicalConditionInTrx(trx, {
            activoId: asset.id,
            nextCondition: AssetTechnicalCondition.EN_FALLA,
            hasSuccessfulMaintenance: false,
            motivo: `Incidencia ${codigoTicket}: ${dto.tituloFalla}`,
            usuarioId: actor.id
          });

          await this.auditWriter.record(trx, {
            usuarioId: actor.id,
            accion: options.isGuidedQr ? 'CREATE_GUIDED_INCIDENT' : 'CREATE_INCIDENT',
            entidad: 'INCIDENCIA',
            entidadId: created.id,
            detalles: { codigoTicket, prioridad, activoId: asset.id }
          });

          await this.auditWriter.recordDomainEvent(trx, {
            entidad: 'INCIDENCIA',
            entidadId: created.id,
            tipoEvento: 'REGISTRO_INCIDENCIA',
            estadoNuevo: IncidentStatus.REGISTRADA,
            usuarioId: actor.id
          });

          return this.toIncidentDto(created) as unknown as Record<string, unknown>;
        }
      )
    );
    return body as unknown as IncidentSummaryDto;
  }

  /** Reporte anónimo y directo vía QR público sin sesión ni técnico (P-02 aprobada el 06-dic-2026). */
  async createAnonymousQrIncident(
    qrToken: string,
    dto: PublicQrIncidentBodyDto,
    meta: { ip?: string | null; userAgent?: string | null; correlationId?: string | null; idempotencyKey?: string } = {}
  ): Promise<IncidentSummaryDto> {
    const asset = await this.assetsService.resolveAssetByQrToken(qrToken);
    if (asset.situacion_patrimonial === 'DE_BAJA') {
      throw new UnprocessableEntityException({
        code: 'ASSET_DECOMMISSIONED',
        message: 'No se puede registrar incidencia sobre un activo DE_BAJA'
      });
    }

    const assetTenantId = (asset as { tenant_id?: string }).tenant_id;
    const runIncidentTx = async (trx: Parameters<KyselySupportRepository['insertIncident']>[0]) => {
      const codigoTicket = await this.repo.nextTicketCode(trx);
      const row = await this.repo.insertIncident(trx, {
        codigoTicket,
        activoId: asset.id,
        laboratorioId: asset.laboratorio_id,
        reportadoPorId: null,
        tituloFalla: dto.tituloFalla.trim(),
        descripcion: dto.descripcion.trim(),
        categoriaFalla: dto.categoriaFalla ?? FailureCategory.HARDWARE,
        severidadReportada: IncidentPriority.MEDIA,
        prioridad: IncidentPriority.MEDIA,
        afectaPracticaEnCurso: false,
        informanteExterno: 'ANÓNIMO (QR PÚBLICO)',
        respuestasArbolQr: null,
        evidenciaFotograficaUrl: null
      });

      await this.assetsService.transitionTechnicalConditionInTrx(trx, {
        activoId: asset.id,
        nextCondition: AssetTechnicalCondition.EN_FALLA,
        hasSuccessfulMaintenance: false,
        motivo: `Reporte anónimo QR ${codigoTicket}: ${dto.tituloFalla.trim()}`,
        usuarioId: null,
        actorSistema: 'PUBLIC_QR'
      });

      await this.auditWriter.record(trx, {
        usuarioId: null,
        actorSistema: 'PUBLIC_QR',
        accion: 'CREATE_ANONYMOUS_QR_INCIDENT',
        entidad: 'INCIDENCIA',
        entidadId: row.id,
        detalles: { codigoTicket, activoId: asset.id, qrToken },
        direccionIp: meta.ip ?? null,
        agenteUsuario: meta.userAgent ?? null,
        correlationId: meta.correlationId ?? null
      });

      await this.auditWriter.recordDomainEvent(trx, {
        entidad: 'INCIDENCIA',
        entidadId: row.id,
        tipoEvento: 'REGISTRO_INCIDENCIA_ANONIMA',
        estadoNuevo: IncidentStatus.REGISTRADA,
        usuarioId: null,
        actorSistema: 'PUBLIC_QR'
      });

      return row;
    };

    const created =
      assetTenantId && typeof this.dbService.withTenant === 'function'
        ? await this.dbService.withTenant(assetTenantId, runIncidentTx)
        : await this.dbService.transaction(runIncidentTx);

    return this.toIncidentDto(created);
  }

  async assignTechnician(
    actor: AuthenticatedSessionUser,
    id: string,
    version: number,
    tecnicoId: string
  ): Promise<IncidentSummaryDto> {
    return this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findIncidentByIdInTrx(trx, id);
      if (!existing) throw new NotFoundException({ code: 'INCIDENT_NOT_FOUND', message: 'Incidencia no encontrada' });
      assertValidIncidentTransition(existing.estado as IncidentStatus, IncidentStatus.ASIGNADA);

      const updated = await this.repo.updateIncidentOptimistic(trx, id, version, {
        estado: IncidentStatus.ASIGNADA,
        tecnicoAsignadoId: tecnicoId
      });
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });

      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'ASSIGN_INCIDENT',
        entidad: 'INCIDENCIA',
        entidadId: id,
        detalles: { tecnicoId }
      });
      return this.toIncidentDto(updated);
    });
  }

  async recordDiagnostic(
    actor: AuthenticatedSessionUser,
    id: string,
    version: number,
    dto: RecordDiagnosticBodyDto
  ): Promise<IncidentSummaryDto> {
    return this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findIncidentByIdInTrx(trx, id);
      if (!existing) throw new NotFoundException({ code: 'INCIDENT_NOT_FOUND', message: 'Incidencia no encontrada' });

      // DEC-01: dos pasos (ASIGNADA -> EN_DIAGNOSTICO -> EN_ATENCION) o desde EN_DIAGNOSTICO -> EN_ATENCION
      const cur = existing.estado as IncidentStatus;
      if (cur !== IncidentStatus.ASIGNADA && cur !== IncidentStatus.EN_DIAGNOSTICO) {
        assertValidIncidentTransition(cur, IncidentStatus.EN_DIAGNOSTICO);
      }

      await this.repo.insertDiagnostic(trx, {
        incidenciaId: id,
        tecnicoId: actor.id,
        causaRaiz: dto.causaRaiz,
        accionPropuesta: dto.accionPropuesta,
        tiempoEstimadoMinutos: dto.tiempoEstimadoMinutos,
        requiereRepuestos: dto.requiereRepuestos ?? false,
        detalleRepuestos: dto.detalleRepuestos ?? null
      });

      const updated = await this.repo.updateIncidentOptimistic(trx, id, version, {
        estado: IncidentStatus.EN_ATENCION
      });
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });

      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'RECORD_DIAGNOSTIC',
        entidad: 'INCIDENCIA',
        entidadId: id,
        detalles: { tiempoEstimadoMinutos: dto.tiempoEstimadoMinutos }
      });
      return this.toIncidentDto(updated);
    });
  }

  async transitionState(
    actor: AuthenticatedSessionUser,
    id: string,
    version: number,
    dto: TransitionIncidentBodyDto
  ): Promise<IncidentSummaryDto> {
    return this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findIncidentByIdInTrx(trx, id);
      if (!existing) throw new NotFoundException({ code: 'INCIDENT_NOT_FOUND', message: 'Incidencia no encontrada' });
      assertValidIncidentTransition(existing.estado as IncidentStatus, dto.estado, {
        motivoCancelacion: dto.motivoCancelacion,
        observacionReapertura: dto.observacionReapertura
      });

      const updated = await this.repo.updateIncidentOptimistic(trx, id, version, {
        estado: dto.estado,
        motivoCancelacion: dto.motivoCancelacion ?? undefined,
        observacionReapertura: dto.observacionReapertura ?? undefined,
        fechaResolucion: dto.estado === IncidentStatus.RESUELTA ? new Date() : undefined,
        fechaCierre: dto.estado === IncidentStatus.CERRADA ? new Date() : undefined
      });
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });

      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'TRANSITION_INCIDENT_STATE',
        entidad: 'INCIDENCIA',
        entidadId: id,
        detalles: { estadoPrevio: existing.estado, estadoNuevo: dto.estado }
      });
      return this.toIncidentDto(updated);
    });
  }

  async recordCorrectiveMaintenance(
    actor: AuthenticatedSessionUser,
    dto: CorrectiveMaintenanceBodyDto,
    idempotencyKey?: string
  ) {
    const { body } = await this.dbService.transaction(async (trx) =>
      this.idempotency.executeDurable(
        trx,
        { key: idempotencyKey, usuarioId: actor.id, operacion: 'RECORD_CORRECTIVE_MAINTENANCE', payload: dto },
        async () => {
          const ticket = await this.repo.findIncidentByIdInTrx(trx, dto.incidenciaId);
          if (!ticket) throw new NotFoundException({ code: 'INCIDENT_NOT_FOUND', message: 'Incidencia no encontrada' });

          if (ticket.estado !== IncidentStatus.EN_ATENCION) {
            throw new UnprocessableEntityException({
              code: 'ILLEGAL_STATE_TRANSITION',
              message: 'El mantenimiento correctivo requiere incidencia en estado EN_ATENCION'
            });
          }

          const maint = await this.repo.insertCorrectiveMaintenance(trx, {
            incidenciaId: ticket.id,
            activoId: ticket.activo_id,
            tecnicoId: actor.id,
            accionesRealizadas: dto.accionesRealizadas,
            resultado: dto.resultado,
            observaciones: dto.observaciones ?? null,
            duracionMinutos: dto.duracionMinutos
          });

          if (dto.resultado === MaintenanceOutcome.EXITOSO) {
            await this.assetsService.transitionTechnicalConditionInTrx(trx, {
              activoId: ticket.activo_id,
              nextCondition: AssetTechnicalCondition.OPERATIVO,
              hasSuccessfulMaintenance: true,
              motivo: `Mantenimiento correctivo exitoso (${ticket.codigo_ticket})`,
              usuarioId: actor.id
            });
            await this.repo.updateIncidentOptimistic(trx, ticket.id, ticket.version, {
              estado: IncidentStatus.RESUELTA,
              fechaResolucion: new Date()
            });
          } else {
            // INV-ACT-03 / INV-INC-03: mantenimiento FALLIDO mantiene EN_FALLA y la incidencia abierta.
            await this.assetsService.transitionTechnicalConditionInTrx(trx, {
              activoId: ticket.activo_id,
              nextCondition: AssetTechnicalCondition.EN_FALLA,
              hasSuccessfulMaintenance: false,
              motivo: `Mantenimiento correctivo fallido (${ticket.codigo_ticket})`,
              usuarioId: actor.id
            });
          }

          await this.auditWriter.record(trx, {
            usuarioId: actor.id,
            accion: 'CORRECTIVE_MAINTENANCE',
            entidad: 'INCIDENCIA',
            entidadId: ticket.id,
            detalles: { resultado: dto.resultado, mantenimientoId: maint.id }
          });

          return maint as unknown as Record<string, unknown>;
        }
      )
    );
    return body;
  }

  async listPreventiveOrders(labId?: string): Promise<PreventiveOrderDto[]> {
    const rows = await this.repo.listPreventiveOrders(labId);
    return rows.map((r) => ({
      id: r.id,
      activoId: r.activo_id,
      laboratorioId: r.laboratorio_id,
      programadoPorId: r.programado_por_id,
      tecnicoAsignadoId: r.tecnico_asignado_id,
      fechaProgramada: toDateOnly(r.fecha_programada),
      estado: r.estado as PreventiveOrderStatus,
      resultado: (r.resultado as MaintenanceOutcome | null) ?? null,
      version: r.version
    }));
  }

  async schedulePreventive(actor: AuthenticatedSessionUser, dto: SchedulePreventiveBodyDto): Promise<PreventiveOrderDto> {
    return this.dbService.transaction(async (trx) => {
      const created = await this.repo.insertPreventiveOrder(trx, {
        activoId: dto.activoId,
        laboratorioId: dto.laboratorioId,
        programadoPorId: actor.id,
        tecnicoAsignadoId: dto.tecnicoAsignadoId ?? null,
        fechaProgramada: dto.fechaProgramada,
        checklistPlantilla: dto.checklistPlantilla
      });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'SCHEDULE_PREVENTIVE',
        entidad: 'ORDEN_PREVENTIVA',
        entidadId: created.id,
        detalles: { activoId: dto.activoId, fechaProgramada: dto.fechaProgramada }
      });
      return {
        id: created.id,
        activoId: created.activo_id,
        laboratorioId: created.laboratorio_id,
        programadoPorId: created.programado_por_id,
        tecnicoAsignadoId: created.tecnico_asignado_id,
        fechaProgramada: toDateOnly(created.fecha_programada),
        estado: created.estado as PreventiveOrderStatus,
        resultado: null,
        version: created.version
      };
    });
  }

  async startPreventive(actor: AuthenticatedSessionUser, id: string, version: number) {
    return this.dbService.transaction(async (trx) => {
      const order = await this.repo.findPreventiveByIdInTrx(trx, id);
      if (!order) throw new NotFoundException({ code: 'PREVENTIVE_ORDER_NOT_FOUND', message: 'Orden preventiva no encontrada' });
      if (order.estado !== 'PROGRAMADO') {
        throw new UnprocessableEntityException({ code: 'ILLEGAL_STATE_TRANSITION', message: 'Solo se inicia una orden PROGRAMADO' });
      }
      await this.assetsService.transitionTechnicalConditionInTrx(trx, {
        activoId: order.activo_id,
        nextCondition: AssetTechnicalCondition.EN_MANTENIMIENTO,
        hasSuccessfulMaintenance: false,
        motivo: `Inicio de preventivo ${order.id} (P-05)`,
        usuarioId: actor.id
      });
      const updated = await this.repo.updatePreventiveOptimistic(trx, id, version, {
        estado: 'EN_EJECUCION',
        iniciadoEn: new Date()
      });
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });
      return updated;
    });
  }

  async executePreventive(actor: AuthenticatedSessionUser, id: string, version: number, dto: ExecutePreventiveBodyDto) {
    if (!Array.isArray(dto.checklistEjecutado) || dto.checklistEjecutado.length === 0) {
      throw new UnprocessableEntityException({
        code: 'INCOMPLETE_CHECKLIST',
        message: 'Debe completar el checklist de mantenimiento preventivo'
      });
    }
    return this.dbService.transaction(async (trx) => {
      const order = await this.repo.findPreventiveByIdInTrx(trx, id);
      if (!order) throw new NotFoundException({ code: 'PREVENTIVE_ORDER_NOT_FOUND', message: 'Orden preventiva no encontrada' });
      if (order.estado !== 'EN_EJECUCION') {
        throw new UnprocessableEntityException({ code: 'ILLEGAL_STATE_TRANSITION', message: 'La orden debe estar EN_EJECUCION' });
      }

      const nextCondition =
        dto.resultado === MaintenanceOutcome.EXITOSO
          ? AssetTechnicalCondition.OPERATIVO
          : AssetTechnicalCondition.EN_FALLA;

      await this.assetsService.transitionTechnicalConditionInTrx(trx, {
        activoId: order.activo_id,
        nextCondition,
        hasSuccessfulMaintenance: dto.resultado === MaintenanceOutcome.EXITOSO,
        motivo: `Ejecución preventivo ${order.id}: ${dto.resultado}`,
        usuarioId: actor.id
      });

      const updated = await this.repo.updatePreventiveOptimistic(trx, id, version, {
        estado: 'COMPLETADO',
        resultado: dto.resultado,
        checklistEjecutado: dto.checklistEjecutado,
        observaciones: dto.observaciones ?? null,
        completadoEn: new Date()
      });
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'EXECUTE_PREVENTIVE',
        entidad: 'ORDEN_PREVENTIVA',
        entidadId: id,
        detalles: { resultado: dto.resultado }
      });
      return updated;
    });
  }

  async listMsds() {
    return this.repo.listMsds();
  }

  async listEppVerifications(labId?: string) {
    return this.repo.listEppVerifications(labId);
  }

  async verifyEpp(actor: AuthenticatedSessionUser, dto: VerifyEppBodyDto) {
    return this.dbService.transaction(async (trx) => {
      const created = await this.repo.insertEppVerification(trx, {
        laboratorioId: dto.laboratorioId,
        sesionReferencia: dto.sesionReferencia,
        responsableId: actor.id,
        eppExigido: dto.eppExigido,
        conformidadTotal: dto.conformidadTotal,
        observaciones: dto.observaciones ?? null
      });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'VERIFY_SST_EPP',
        entidad: 'SST_EPP',
        entidadId: created.id,
        detalles: { laboratorioId: dto.laboratorioId, conformidadTotal: dto.conformidadTotal }
      });
      return created;
    });
  }

  async listEmergencyDevices(labId?: string) {
    return this.repo.listEmergencyDevices(labId);
  }

  async inspectEmergencyDevice(actor: AuthenticatedSessionUser, dto: InspectSstDeviceBodyDto) {
    return this.dbService.transaction(async (trx) => {
      const created = await this.repo.insertDeviceInspection(trx, {
        dispositivoId: dto.dispositivoId,
        inspectorId: actor.id,
        checklistResultado: dto.checklistResultado,
        resultado: dto.resultado,
        observaciones: dto.observaciones ?? null
      });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'INSPECT_SST_DEVICE',
        entidad: 'DISPOSITIVO_SST',
        entidadId: dto.dispositivoId,
        detalles: { resultado: dto.resultado }
      });
      return created;
    });
  }

  async listKitLoans(labId?: string): Promise<LoanKitDto[]> {
    const rows = await this.repo.listKitLoans(labId);
    return rows.map((r) => ({
      id: r.id,
      laboratorioId: r.laboratorio_id,
      responsableEntregaId: r.responsable_entrega_id,
      receptorIdentificacion: r.receptor_identificacion,
      receptorNombre: r.receptor_nombre,
      itemsChecklist: r.items_checklist as Record<string, unknown>[],
      trazoAceptacionHash: r.trazo_aceptacion_hash,
      estado: r.estado as KitLoanStatus,
      entregadoEn: r.entregado_en instanceof Date ? r.entregado_en.toISOString() : String(r.entregado_en),
      devueltoEn: r.devuelto_en ? (r.devuelto_en instanceof Date ? r.devuelto_en.toISOString() : String(r.devuelto_en)) : null,
      version: r.version
    }));
  }

  async dispatchKitLoan(actor: AuthenticatedSessionUser, dto: DispatchKitLoanBodyDto): Promise<LoanKitDto> {
    const trazoHash = createHash('sha256').update(dto.trazoAceptacionBase64).digest('hex');
    return this.dbService.transaction(async (trx) => {
      const created = await this.repo.insertKitLoan(trx, {
        laboratorioId: dto.laboratorioId,
        responsableEntregaId: actor.id,
        receptorIdentificacion: dto.receptorIdentificacion,
        receptorNombre: dto.receptorNombre,
        itemsChecklist: dto.itemsChecklist,
        trazoAceptacionHash: trazoHash
      });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'DISPATCH_KIT_LOAN',
        entidad: 'PRESTAMO_KIT',
        entidadId: created.id,
        detalles: { laboratorioId: dto.laboratorioId }
      });
      return {
        id: created.id,
        laboratorioId: created.laboratorio_id,
        responsableEntregaId: created.responsable_entrega_id,
        receptorIdentificacion: created.receptor_identificacion,
        receptorNombre: created.receptor_nombre,
        itemsChecklist: created.items_checklist as Record<string, unknown>[],
        trazoAceptacionHash: created.trazo_aceptacion_hash,
        estado: created.estado as KitLoanStatus,
        entregadoEn: created.entregado_en instanceof Date ? created.entregado_en.toISOString() : String(created.entregado_en),
        devueltoEn: null,
        version: created.version
      };
    });
  }

  async returnKitLoan(actor: AuthenticatedSessionUser, id: string, version: number, dto: ReturnKitLoanBodyDto) {
    return this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findKitLoanByIdInTrx(trx, id);
      if (!existing) throw new NotFoundException({ code: 'KIT_LOAN_NOT_FOUND', message: 'Préstamo de kit no encontrado' });
      const updated = await this.repo.returnKitLoanOptimistic(trx, id, version, dto.estado, dto.observacionesDevolucion);
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'RETURN_KIT_LOAN',
        entidad: 'PRESTAMO_KIT',
        entidadId: id,
        detalles: { estado: dto.estado }
      });
      return updated;
    });
  }

  /** Puerto público (`MaintenanceStatusPort`) para verificación previa académica (M6). */
  async countOpenIncidentsForLab(labId: string): Promise<number> {
    const res = await this.repo.listIncidents({ laboratorioId: labId, page: 1, pageSize: 1 });
    return res.total;
  }

  private toIncidentDto(r: NonNullable<Awaited<ReturnType<KyselySupportRepository['findIncidentById']>>>): IncidentSummaryDto {
    return {
      id: r.id,
      codigoTicket: r.codigo_ticket,
      activoId: r.activo_id,
      laboratorioId: r.laboratorio_id,
      tituloFalla: r.titulo_falla,
      descripcion: r.descripcion,
      categoriaFalla: r.categoria_falla as FailureCategory,
      severidadReportada: r.severidad_reportada as IncidentPriority,
      prioridad: r.prioridad as IncidentPriority,
      estado: r.estado as IncidentStatus,
      afectaPracticaEnCurso: r.afecta_practica_en_curso,
      reportadoPorId: r.reportado_por_id,
      tecnicoAsignadoId: r.tecnico_asignado_id,
      informanteExterno: r.informante_externo,
      version: r.version,
      fechaCreacion: r.fecha_creacion instanceof Date ? r.fecha_creacion.toISOString() : String(r.fecha_creacion),
      fechaResolucion: r.fecha_resolucion ? (r.fecha_resolucion instanceof Date ? r.fecha_resolucion.toISOString() : String(r.fecha_resolucion)) : null,
      fechaCierre: r.fecha_cierre ? (r.fecha_cierre instanceof Date ? r.fecha_cierre.toISOString() : String(r.fecha_cierre)) : null
    };
  }
}
