import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedSessionUser } from '../../common/decorators/current-user.decorator';
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class AcademicR2Service {
  constructor(private readonly dbService: DatabaseService) {}

  async listReservations(tenantId: string) {
    return this.dbService.db
      .selectFrom('reservas_laboratorio')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('fecha_inicio', 'asc')
      .execute();
  }

  async createReservation(
    actor: AuthenticatedSessionUser,
    body: {
      laboratorioId: string;
      puestoId?: string;
      tipoReserva: 'DOCENCIA' | 'INVESTIGACION' | 'OPEN_LAB';
      fechaInicio: string;
      fechaFin: string;
      motivo: string;
    }
  ) {
    if (!body?.laboratorioId || !body?.fechaInicio || !body?.fechaFin || !body?.motivo?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'laboratorioId, fechaInicio, fechaFin y motivo son obligatorios' });
    }
    const start = new Date(body.fechaInicio);
    const end = new Date(body.fechaFin);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      throw new BadRequestException({ code: 'INVALID_DATE_RANGE', message: 'Rango de fechas inválido' });
    }
    const tenantId = actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001';
    return this.dbService.withTenant(tenantId, async (trx) => {
      let overlapQ = trx
        .selectFrom('reservas_laboratorio')
        .select('id')
        .where('laboratorio_id', '=', body.laboratorioId)
        .where('estado', '=', 'CONFIRMADA')
        .where('fecha_inicio', '<', end)
        .where('fecha_fin', '>', start);
      if (body.puestoId) {
        overlapQ = overlapQ.where('puesto_id', '=', body.puestoId);
      }
      const overlap = await overlapQ.executeTakeFirst();
      if (overlap) {
        throw new ConflictException({ code: 'RESERVATION_CONFLICT', message: 'Existe una reserva confirmada en ese horario' });
      }
      if ((body.tipoReserva || 'DOCENCIA') === 'OPEN_LAB') {
        const curricular = await trx
          .selectFrom('sesiones_practica')
          .select('id')
          .where('laboratorio_id', '=', body.laboratorioId)
          .where('estado', '=', 'ABIERTA')
          .executeTakeFirst();
        if (curricular) {
          throw new ConflictException({
            code: 'CURRICULAR_SESSION_CONFLICT',
            message: 'Existe una sesión curricular prioritaria en ese laboratorio (RN-STU-02)'
          });
        }
      }
      return trx
        .insertInto('reservas_laboratorio')
        .values({
          tenant_id: tenantId,
          laboratorio_id: body.laboratorioId,
          puesto_id: body.puestoId ?? null,
          solicitante_id: actor.id,
          tipo_reserva: body.tipoReserva || 'DOCENCIA',
          fecha_inicio: start,
          fecha_fin: end,
          motivo: body.motivo.trim()
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async getSessionReadiness(tenantId: string, sesionId: string) {
    const sesion = await this.dbService.withTenant(tenantId, (trx) =>
      trx
        .selectFrom('sesiones_practica')
        .select(['id', 'laboratorio_id', 'estado'])
        .where('id', '=', sesionId)
        .executeTakeFirst()
    );
    if (!sesion) throw new NotFoundException({ code: 'SESSION_NOT_FOUND', message: 'Sesión de práctica no encontrada' });

    const activos = await this.dbService.withTenant(tenantId, (trx) =>
      trx
        .selectFrom('activos')
        .select(['id', 'condicion_tecnica', 'disponibilidad'])
        .where('laboratorio_id', '=', sesion.laboratorio_id)
        .execute()
    );
    const operativos = activos.filter((a) => a.condicion_tecnica === 'OPERATIVO' && a.disponibilidad === 'DISPONIBLE').length;
    return {
      sesionId,
      laboratorioId: sesion.laboratorio_id,
      totalActivos: activos.length,
      activosOperativos: operativos,
      aptoParaPractica: activos.length === 0 || operativos > 0
    };
  }

  async auditSessionReadiness(actor: AuthenticatedSessionUser, sesionId: string) {
    const tenantId = actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001';
    const readiness = await this.getSessionReadiness(tenantId, sesionId);
    return { ...readiness, auditadoPorId: actor.id, auditadoEn: new Date().toISOString() };
  }

  async findAlternativeLabs(tenantId: string, body: { laboratorioId?: string; capacidadMinima?: number }) {
    const labs = await this.dbService.withTenant(tenantId, (trx) =>
      trx
        .selectFrom('laboratorios')
        .select(['id', 'codigo_sala', 'nombre_lab', 'capacidad_puestos', 'tipo_laboratorio', 'esta_activo'])
        .where('esta_activo', '=', true)
        .execute()
    );
    const minCap = Number(body?.capacidadMinima ?? 1);
    return labs.filter((l) => l.id !== body?.laboratorioId && l.capacidad_puestos >= minCap);
  }

  async listExperimentalRuns(tenantId: string) {
    return this.dbService.db
      .selectFrom('corridas_experimentales')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('ejecutado_en', 'desc')
      .execute();
  }

  async createExperimentalRun(
    actor: AuthenticatedSessionUser,
    body: {
      laboratorioId: string;
      activoId: string;
      investigadorNombre: string;
      proyectoCodigo: string;
      parametrosCorrida?: Record<string, unknown>;
      duracionMinutos: number;
    }
  ) {
    if (!body?.laboratorioId || !body?.activoId || !body?.investigadorNombre?.trim() || !body?.proyectoCodigo?.trim() || !(body?.duracionMinutos > 0)) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Datos de corrida experimental incompletos' });
    }
    const tenantId = actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001';
    return this.dbService.withTenant(tenantId, async (trx) => {
      return trx
        .insertInto('corridas_experimentales')
        .values({
          tenant_id: tenantId,
          laboratorio_id: body.laboratorioId,
          activo_id: body.activoId,
          investigador_nombre: body.investigadorNombre.trim(),
          proyecto_codigo: body.proyectoCodigo.trim(),
          parametros_corrida: body.parametrosCorrida ?? {},
          duracion_minutos: body.duracionMinutos,
          registrado_por_id: actor.id
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async getOpenLabAvailability(tenantId: string, laboratorioId?: string) {
    const puestos = await this.dbService.withTenant(tenantId, (trx) => {
      let q = trx
        .selectFrom('puestos_trabajo')
        .select(['id', 'laboratorio_id', 'codigo_puesto', 'etiqueta', 'condicion'])
        .where('condicion', '=', 'HABILITADO');
      if (laboratorioId) q = q.where('laboratorio_id', '=', laboratorioId);
      return q.execute();
    });
    return { puestosDisponibles: puestos };
  }

  async reserveOpenLab(
    actor: AuthenticatedSessionUser,
    body: { laboratorioId: string; puestoId?: string; fechaInicio: string; fechaFin: string; motivo?: string }
  ) {
    return this.createReservation(actor, {
      laboratorioId: body?.laboratorioId,
      puestoId: body?.puestoId,
      tipoReserva: 'OPEN_LAB',
      fechaInicio: body?.fechaInicio,
      fechaFin: body?.fechaFin,
      motivo: body?.motivo?.trim() || 'Turno libre Open Lab'
    });
  }
}
