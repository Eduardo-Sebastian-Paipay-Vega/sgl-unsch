import { Injectable } from '@nestjs/common';
import { sql, type Transaction } from 'kysely';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import type { Database } from '../../../infrastructure/database/database.types';

@Injectable()
export class KyselySupportRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async nextTicketCode(trx: Transaction<Database>): Promise<string> {
    const res = await sql<{ seq: string }>`SELECT nextval('seq_ticket_incidencia')::text AS seq`.execute(trx);
    const seqNum = String(res.rows[0]?.seq ?? '1').padStart(6, '0');
    const year = new Date().getUTCFullYear();
    return `INC-${year}-${seqNum}`;
  }

  async listIncidents(filter: {
    allowedLabIds?: string[];
    laboratorioId?: string;
    estado?: string;
    prioridad?: string;
    page: number;
    pageSize: number;
  }) {
    let base = this.dbService.db.selectFrom('tickets_incidencia');
    if (filter.allowedLabIds) {
      if (filter.allowedLabIds.length === 0) return { items: [], total: 0 };
      base = base.where('laboratorio_id', 'in', filter.allowedLabIds);
    }
    if (filter.laboratorioId) base = base.where('laboratorio_id', '=', filter.laboratorioId);
    if (filter.estado) base = base.where('estado', '=', filter.estado as 'REGISTRADA');
    if (filter.prioridad) base = base.where('prioridad', '=', filter.prioridad as 'MEDIA');

    const offset = (filter.page - 1) * filter.pageSize;
    const [items, countRow] = await Promise.all([
      base.selectAll().orderBy('fecha_creacion', 'desc').limit(filter.pageSize).offset(offset).execute(),
      base.select((eb) => eb.fn.countAll<string>().as('total')).executeTakeFirst()
    ]);
    return { items, total: Number(countRow?.total ?? 0) };
  }

  async findIncidentById(id: string) {
    return this.dbService.db.selectFrom('tickets_incidencia').selectAll().where('id', '=', id).executeTakeFirst();
  }

  async findIncidentByIdInTrx(trx: Transaction<Database>, id: string) {
    return trx.selectFrom('tickets_incidencia').selectAll().where('id', '=', id).executeTakeFirst();
  }

  async findIncidentDetails(id: string) {
    const [ticket, diagnostics, correctives] = await Promise.all([
      this.findIncidentById(id),
      this.dbService.db
        .selectFrom('diagnosticos_incidencia')
        .selectAll()
        .where('incidencia_id', '=', id)
        .orderBy('registrado_en', 'desc')
        .execute(),
      this.dbService.db
        .selectFrom('mantenimientos_correctivos')
        .selectAll()
        .where('incidencia_id', '=', id)
        .orderBy('ejecutado_en', 'desc')
        .execute()
    ]);
    return { ticket, diagnostics, correctives };
  }

  async insertIncident(
    trx: Transaction<Database>,
    data: {
      codigoTicket: string;
      activoId: string;
      laboratorioId: string;
      reportadoPorId: string | null;
      tituloFalla: string;
      descripcion: string;
      categoriaFalla: 'HARDWARE' | 'SOFTWARE' | 'RED' | 'ELECTRICA' | 'INSTRUMENTAL' | 'OTRA';
      severidadReportada: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
      prioridad: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
      afectaPracticaEnCurso: boolean;
      informanteExterno?: string | null;
      respuestasArbolQr?: Record<string, unknown> | null;
      evidenciaFotograficaUrl?: string | null;
    }
  ) {
    return trx
      .insertInto('tickets_incidencia')
      .values({
        codigo_ticket: data.codigoTicket,
        activo_id: data.activoId,
        laboratorio_id: data.laboratorioId,
        reportado_por_id: data.reportadoPorId,
        titulo_falla: data.tituloFalla,
        descripcion: data.descripcion,
        categoria_falla: data.categoriaFalla,
        severidad_reportada: data.severidadReportada,
        prioridad: data.prioridad,
        estado: 'REGISTRADA',
        afecta_practica_en_curso: data.afectaPracticaEnCurso,
        informante_externo: data.informanteExterno ?? null,
        respuestas_arbol_qr: data.respuestasArbolQr ?? null,
        evidencia_fotografica_url: data.evidenciaFotograficaUrl ?? null
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async updateIncidentOptimistic(
    trx: Transaction<Database>,
    id: string,
    version: number,
    patch: {
      estado?: 'REGISTRADA' | 'ASIGNADA' | 'EN_DIAGNOSTICO' | 'EN_ATENCION' | 'RESUELTA' | 'CERRADA' | 'CANCELADA';
      tecnicoAsignadoId?: string | null;
      motivoCancelacion?: string | null;
      observacionReapertura?: string | null;
      fechaResolucion?: Date | null;
      fechaCierre?: Date | null;
    }
  ) {
    return trx
      .updateTable('tickets_incidencia')
      .set({
        ...(patch.estado !== undefined ? { estado: patch.estado } : {}),
        ...(patch.tecnicoAsignadoId !== undefined ? { tecnico_asignado_id: patch.tecnicoAsignadoId } : {}),
        ...(patch.motivoCancelacion !== undefined ? { motivo_cancelacion: patch.motivoCancelacion } : {}),
        ...(patch.observacionReapertura !== undefined ? { observacion_reapertura: patch.observacionReapertura } : {}),
        ...(patch.fechaResolucion !== undefined ? { fecha_resolucion: patch.fechaResolucion } : {}),
        ...(patch.fechaCierre !== undefined ? { fecha_cierre: patch.fechaCierre } : {}),
        version: version + 1
      })
      .where('id', '=', id)
      .where('version', '=', version)
      .returningAll()
      .executeTakeFirst();
  }

  async insertDiagnostic(
    trx: Transaction<Database>,
    data: {
      incidenciaId: string;
      tecnicoId: string;
      causaRaiz: string;
      accionPropuesta: string;
      tiempoEstimadoMinutos: number;
      requiereRepuestos: boolean;
      detalleRepuestos?: string | null;
    }
  ) {
    return trx
      .insertInto('diagnosticos_incidencia')
      .values({
        incidencia_id: data.incidenciaId,
        tecnico_id: data.tecnicoId,
        causa_raiz: data.causaRaiz,
        accion_propuesta: data.accionPropuesta,
        tiempo_estimado_minutos: data.tiempoEstimadoMinutos,
        requiere_repuestos: data.requiereRepuestos,
        detalle_repuestos: data.detalleRepuestos ?? null
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async insertCorrectiveMaintenance(
    trx: Transaction<Database>,
    data: {
      incidenciaId: string;
      activoId: string;
      tecnicoId: string;
      accionesRealizadas: string;
      resultado: 'EXITOSO' | 'FALLIDO';
      observaciones?: string | null;
      duracionMinutos: number;
    }
  ) {
    return trx
      .insertInto('mantenimientos_correctivos')
      .values({
        incidencia_id: data.incidenciaId,
        activo_id: data.activoId,
        tecnico_id: data.tecnicoId,
        acciones_realizadas: data.accionesRealizadas,
        resultado: data.resultado,
        observaciones: data.observaciones ?? null,
        duracion_minutos: data.duracionMinutos
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  // ---- Preventivos ----
  async listPreventiveOrders(labId?: string) {
    let q = this.dbService.db.selectFrom('ordenes_mantenimiento_preventivo').selectAll();
    if (labId) q = q.where('laboratorio_id', '=', labId);
    return q.orderBy('fecha_programada', 'asc').execute();
  }

  async findPreventiveByIdInTrx(trx: Transaction<Database>, id: string) {
    return trx.selectFrom('ordenes_mantenimiento_preventivo').selectAll().where('id', '=', id).executeTakeFirst();
  }

  async insertPreventiveOrder(
    trx: Transaction<Database>,
    data: {
      activoId: string;
      laboratorioId: string;
      programadoPorId: string;
      tecnicoAsignadoId?: string | null;
      fechaProgramada: string;
      checklistPlantilla: Record<string, unknown>[];
    }
  ) {
    return trx
      .insertInto('ordenes_mantenimiento_preventivo')
      .values({
        activo_id: data.activoId,
        laboratorio_id: data.laboratorioId,
        programado_por_id: data.programadoPorId,
        tecnico_asignado_id: data.tecnicoAsignadoId ?? null,
        fecha_programada: data.fechaProgramada,
        checklist_plantilla: data.checklistPlantilla
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async updatePreventiveOptimistic(
    trx: Transaction<Database>,
    id: string,
    version: number,
    patch: {
      estado?: 'PROGRAMADO' | 'EN_EJECUCION' | 'COMPLETADO' | 'CANCELADO';
      resultado?: 'EXITOSO' | 'FALLIDO' | null;
      checklistEjecutado?: Record<string, unknown>[] | null;
      observaciones?: string | null;
      iniciadoEn?: Date | null;
      completadoEn?: Date | null;
    }
  ) {
    return trx
      .updateTable('ordenes_mantenimiento_preventivo')
      .set({
        ...(patch.estado !== undefined ? { estado: patch.estado } : {}),
        ...(patch.resultado !== undefined ? { resultado: patch.resultado } : {}),
        ...(patch.checklistEjecutado !== undefined ? { checklist_ejecutado: patch.checklistEjecutado } : {}),
        ...(patch.observaciones !== undefined ? { observaciones: patch.observaciones } : {}),
        ...(patch.iniciadoEn !== undefined ? { iniciado_en: patch.iniciadoEn } : {}),
        ...(patch.completadoEn !== undefined ? { completado_en: patch.completadoEn } : {}),
        version: version + 1
      })
      .where('id', '=', id)
      .where('version', '=', version)
      .returningAll()
      .executeTakeFirst();
  }

  // ---- SST & Kits ----
  async listMsds() {
    return this.dbService.db.selectFrom('hojas_seguridad_msds').selectAll().where('vigente', '=', true).orderBy('codigo_sustancia', 'asc').execute();
  }

  async listEppVerifications(labId?: string) {
    let q = this.dbService.db.selectFrom('verificaciones_epp_practica').selectAll();
    if (labId) q = q.where('laboratorio_id', '=', labId);
    return q.orderBy('registrado_en', 'desc').limit(50).execute();
  }

  async insertEppVerification(
    trx: Transaction<Database>,
    data: {
      laboratorioId: string;
      sesionReferencia: string;
      responsableId: string;
      eppExigido: Record<string, unknown>[];
      conformidadTotal: boolean;
      observaciones?: string | null;
    }
  ) {
    return trx
      .insertInto('verificaciones_epp_practica')
      .values({
        laboratorio_id: data.laboratorioId,
        sesion_referencia: data.sesionReferencia,
        responsable_id: data.responsableId,
        epp_exigido: data.eppExigido,
        conformidad_total: data.conformidadTotal,
        observaciones: data.observaciones ?? null
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async listEmergencyDevices(labId?: string) {
    let q = this.dbService.db.selectFrom('dispositivos_emergencia_sst').selectAll();
    if (labId) q = q.where('laboratorio_id', '=', labId);
    return q.orderBy('codigo_dispositivo', 'asc').execute();
  }

  async insertDeviceInspection(
    trx: Transaction<Database>,
    data: {
      dispositivoId: string;
      inspectorId: string;
      checklistResultado: Record<string, unknown>;
      resultado: 'CONFORME' | 'NO_CONFORME';
      observaciones?: string | null;
    }
  ) {
    return trx
      .insertInto('inspecciones_dispositivos_sst')
      .values({
        dispositivo_id: data.dispositivoId,
        inspector_id: data.inspectorId,
        checklist_resultado: data.checklistResultado,
        resultado: data.resultado,
        observaciones: data.observaciones ?? null
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async listKitLoans(labId?: string) {
    let q = this.dbService.db.selectFrom('prestamos_kits_instrumental').selectAll();
    if (labId) q = q.where('laboratorio_id', '=', labId);
    return q.orderBy('entregado_en', 'desc').execute();
  }

  async findKitLoanByIdInTrx(trx: Transaction<Database>, id: string) {
    return trx.selectFrom('prestamos_kits_instrumental').selectAll().where('id', '=', id).executeTakeFirst();
  }

  async insertKitLoan(
    trx: Transaction<Database>,
    data: {
      laboratorioId: string;
      responsableEntregaId: string;
      receptorIdentificacion: string;
      receptorNombre: string;
      itemsChecklist: Record<string, unknown>[];
      trazoAceptacionHash: string;
    }
  ) {
    return trx
      .insertInto('prestamos_kits_instrumental')
      .values({
        laboratorio_id: data.laboratorioId,
        responsable_entrega_id: data.responsableEntregaId,
        receptor_identificacion: data.receptorIdentificacion,
        receptor_nombre: data.receptorNombre,
        items_checklist: data.itemsChecklist,
        trazo_aceptacion_hash: data.trazoAceptacionHash
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async returnKitLoanOptimistic(
    trx: Transaction<Database>,
    id: string,
    version: number,
    estado: 'DEVUELTO' | 'DEVUELTO_CON_OBSERVACION',
    observaciones?: string | null
  ) {
    return trx
      .updateTable('prestamos_kits_instrumental')
      .set({
        estado,
        devuelto_en: new Date(),
        observaciones_devolucion: observaciones ?? null,
        version: version + 1
      })
      .where('id', '=', id)
      .where('version', '=', version)
      .returningAll()
      .executeTakeFirst();
  }
}
