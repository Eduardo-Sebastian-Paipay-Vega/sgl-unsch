import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedSessionUser } from '../../common/decorators/current-user.decorator';
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class AnalyticsR2Service {
  constructor(private readonly dbService: DatabaseService) {}

  async getRecurrentFailures(tenantId: string) {
    const tickets = await this.dbService.withTenant(tenantId, (trx) =>
      trx
        .selectFrom('tickets_incidencia')
        .select(['activo_id', 'categoria_falla', 'estado'])
        .where('estado', '<>', 'CANCELADA')
        .execute()
    );

    const counts = new Map<string, { activoId: string; total: number }>();
    for (const t of tickets) {
      const curr = counts.get(t.activo_id) ?? { activoId: t.activo_id, total: 0 };
      curr.total += 1;
      counts.set(t.activo_id, curr);
    }
    return [...counts.values()].filter((x) => x.total >= 3).sort((a, b) => b.total - a.total);
  }

  async generateReport(tenantId: string, tipo: string) {
    const allowed = new Set(['inventario', 'incidencias', 'mantenimiento', 'sst', 'acreditacion']);
    const normalized = tipo.toLowerCase();
    if (!allowed.has(normalized)) {
      throw new BadRequestException({ code: 'INVALID_REPORT_TYPE', message: `Tipo de reporte no soportado: ${tipo}` });
    }
    const [activos, incidencias] = await this.dbService.withTenant(tenantId, (trx) =>
      Promise.all([
        trx.selectFrom('activos').select(['id', 'condicion_tecnica', 'disponibilidad']).execute(),
        trx.selectFrom('tickets_incidencia').select(['id', 'estado', 'prioridad']).execute()
      ])
    );
    return {
      tipo: normalized,
      generadoEn: new Date().toISOString(),
      resumen: {
        totalActivos: activos.length,
        activosOperativos: activos.filter((a) => a.condicion_tecnica === 'OPERATIVO').length,
        totalIncidencias: incidencias.length
      }
    };
  }

  async exportTabular(tenantId: string, recurso: string) {
    const normalized = recurso.toLowerCase();
    if (normalized === 'activos') {
      const rows = await this.dbService.withTenant(tenantId, (trx) =>
        trx
          .selectFrom('activos')
          .select(['codigo_institucional', 'categoria', 'marca', 'modelo', 'condicion_tecnica', 'disponibilidad'])
          .limit(5000)
          .execute()
      );
      const header = 'codigo_institucional,categoria,marca,modelo,condicion_tecnica,disponibilidad';
      const lines = rows.map(
        (r) => `${r.codigo_institucional},${r.categoria},${r.marca},${r.modelo},${r.condicion_tecnica},${r.disponibilidad}`
      );
      return { recurso: normalized, mime: 'text/csv', totalFilas: rows.length, csv: [header, ...lines].join('\n') };
    }
    if (normalized === 'incidencias') {
      const rows = await this.dbService.withTenant(tenantId, (trx) =>
        trx
          .selectFrom('tickets_incidencia')
          .select(['codigo_ticket', 'categoria_falla', 'prioridad', 'estado'])
          .limit(5000)
          .execute()
      );
      const header = 'codigo_ticket,categoria_falla,prioridad,estado';
      const lines = rows.map((r) => `${r.codigo_ticket},${r.categoria_falla},${r.prioridad},${r.estado}`);
      return { recurso: normalized, mime: 'text/csv', totalFilas: rows.length, csv: [header, ...lines].join('\n') };
    }
    throw new BadRequestException({ code: 'INVALID_EXPORT_RESOURCE', message: `Recurso de exportación no soportado: ${recurso}` });
  }

  async listConsistencyAudits(tenantId: string) {
    return this.dbService.db
      .selectFrom('auditorias_consistencia')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .orderBy('ejecutado_en', 'desc')
      .limit(20)
      .execute();
  }

  async runConsistencyAudit(actor: AuthenticatedSessionUser) {
    const tenantId = actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001';
    return this.dbService.withTenant(tenantId, async (trx) => {
      const activos = await trx
        .selectFrom('activos')
        .select(['id', 'codigo_institucional', 'condicion_tecnica', 'situacion_patrimonial'])
        .execute();
      const hallazgos = activos
        .filter((a) => a.situacion_patrimonial === 'DE_BAJA' && a.condicion_tecnica === 'OPERATIVO')
        .map((a) => ({ activoId: a.id, codigo: a.codigo_institucional, regla: 'INV-ACT-01', detalle: 'Activo DE_BAJA marcado OPERATIVO' }));

      return trx
        .insertInto('auditorias_consistencia')
        .values({
          tenant_id: tenantId,
          ejecutado_por_id: actor.id,
          hallazgos_totales: hallazgos.length,
          detalle_hallazgos: hallazgos
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async getAssetTco(tenantId: string, activoId: string) {
    const asset = await this.dbService.withTenant(tenantId, (trx) =>
      trx
        .selectFrom('activos')
        .select(['id', 'codigo_institucional', 'creado_en'])
        .where('id', '=', activoId)
        .executeTakeFirst()
    );
    if (!asset) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'Activo no encontrado' });

    const correctivos = await this.dbService.db
      .selectFrom('mantenimientos_correctivos')
      .select(['id', 'duracion_minutos'])
      .where('activo_id', '=', activoId)
      .execute();
    const costoAdquisicion = 0;
    const costoMantenimientoEstimado = correctivos.length * 120;
    return {
      activoId: asset.id,
      codigoInstitucional: asset.codigo_institucional,
      costoAdquisicion,
      intervencionesCorrectivas: correctivos.length,
      costoMantenimientoEstimado,
      tcoTotal: costoAdquisicion + costoMantenimientoEstimado
    };
  }

  async evaluateRiskImpact(tenantId: string, body: { laboratorioId?: string }) {
    const open = await this.dbService.withTenant(tenantId, (trx) => {
      let q = trx
        .selectFrom('tickets_incidencia')
        .select(['id', 'prioridad', 'afecta_practica_en_curso', 'laboratorio_id'])
        .where('estado', 'not in', ['RESUELTA', 'CERRADA', 'CANCELADA']);
      if (body?.laboratorioId) q = q.where('laboratorio_id', '=', body.laboratorioId);
      return q.execute();
    });
    const criticas = open.filter((t) => t.prioridad === 'CRITICA' || t.afecta_practica_en_curso).length;
    return {
      totalAbiertas: open.length,
      criticasOConPractica: criticas,
      nivelRiesgo: criticas >= 3 ? 'ALTO' : criticas >= 1 ? 'MEDIO' : 'BAJO'
    };
  }

  async analyzeTelemetryAnomalies(tenantId: string, body: { laboratorioId?: string }) {
    const readings = await this.dbService.db
      .selectFrom('telemetria_lecturas')
      .selectAll()
      .orderBy('recibido_en', 'desc')
      .limit(200)
      .execute();
    return {
      tenantId,
      laboratorioId: body?.laboratorioId ?? null,
      lecturasAnalizadas: readings.length,
      anomaliasDetectadas: 0
    };
  }

  async submitPostPracticeSurvey(
    actor: AuthenticatedSessionUser,
    body: { sesionId?: string; laboratorioId: string; calificacionOrden: number; calificacionEquipos: number; comentario?: string }
  ) {
    if (!body?.laboratorioId || !(body.calificacionOrden >= 1 && body.calificacionOrden <= 5) || !(body.calificacionEquipos >= 1 && body.calificacionEquipos <= 5)) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'laboratorioId y calificaciones entre 1 y 5 son obligatorias' });
    }
    const tenantId = actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001';
    return this.dbService.withTenant(tenantId, async (trx) => {
      return trx
        .insertInto('encuestas_post_practica')
        .values({
          tenant_id: tenantId,
          sesion_id: body.sesionId ?? null,
          laboratorio_id: body.laboratorioId,
          calificacion_orden: body.calificacionOrden,
          calificacion_equipos: body.calificacionEquipos,
          comentario: body.comentario?.trim() ?? null,
          registrado_por_id: actor.id
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    });
  }

  async listIotAlerts(tenantId: string) {
    return this.dbService.db
      .selectFrom('lecturas_iot_ambiental')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .where('alerta_umbral', '=', true)
      .orderBy('capturado_en', 'desc')
      .limit(50)
      .execute();
  }

  async listIotReadings(tenantId: string, labId: string) {
    return this.dbService.db
      .selectFrom('lecturas_iot_ambiental')
      .selectAll()
      .where('tenant_id', '=', tenantId)
      .where('laboratorio_id', '=', labId)
      .orderBy('capturado_en', 'desc')
      .limit(100)
      .execute();
  }

  async ingestIotReading(body: {
    tenantId?: string;
    laboratorioId: string;
    sensorCodigo: string;
    temperaturaC?: number;
    humedadRelativa?: number;
    co2Ppm?: number;
  }) {
    if (!body?.laboratorioId || !body?.sensorCodigo?.trim()) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'laboratorioId y sensorCodigo son obligatorios' });
    }
    const alerta = (body.temperaturaC !== undefined && body.temperaturaC > 32) || (body.co2Ppm !== undefined && body.co2Ppm > 1200);
    return this.dbService.db
      .insertInto('lecturas_iot_ambiental')
      .values({
        tenant_id: body.tenantId ?? '00000000-0000-4000-8000-000000000001',
        laboratorio_id: body.laboratorioId,
        sensor_codigo: body.sensorCodigo.trim(),
        temperatura_c: body.temperaturaC ?? null,
        humedad_relativa: body.humedadRelativa ?? null,
        co2_ppm: body.co2Ppm ?? null,
        alerta_umbral: alerta
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }
}
