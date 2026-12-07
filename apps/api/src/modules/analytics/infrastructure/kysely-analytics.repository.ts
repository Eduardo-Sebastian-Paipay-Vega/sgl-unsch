import { Injectable, NotFoundException } from '@nestjs/common';
import type { Transaction } from 'kysely';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import type { Database } from '../../../infrastructure/database/database.types';

export interface AnalyticsScopeFilter {
  facultadIds?: string[];
  laboratorioIds?: string[];
}

export interface LabLayoutPuestoInput {
  id?: string;
  codigoPuesto: string;
  etiqueta?: string;
  coordenadaX2d: number;
  coordenadaY2d: number;
  condicion?: 'HABILITADO' | 'INHABILITADO';
}

@Injectable()
export class KyselyAnalyticsRepository {
  constructor(private readonly database: DatabaseService) {}

  async getDashboardSummary(scope: AnalyticsScopeFilter): Promise<{
    totalActivos: number;
    activosOperativos: number;
    activosInoperativos: number;
    incidenciasAbiertas: number;
    ordenesPreventivasPendientes: number;
    laboratoriosOperativos: number;
    generadoEn: string;
  }> {
    const db = this.database.db;

    let activosQuery = db
      .selectFrom('activos')
      .select(['id', 'condicion_tecnica', 'situacion_patrimonial', 'laboratorio_id']);
    let incidenciasQuery = db
      .selectFrom('tickets_incidencia')
      .select(['id', 'estado', 'laboratorio_id']);
    let ordenesQuery = db
      .selectFrom('ordenes_mantenimiento_preventivo')
      .select(['id', 'estado', 'laboratorio_id']);
    let labsQuery = db
      .selectFrom('laboratorios')
      .select(['id', 'esta_activo', 'escuela_id']);

    if (scope.laboratorioIds && scope.laboratorioIds.length > 0) {
      activosQuery = activosQuery.where('laboratorio_id', 'in', scope.laboratorioIds);
      incidenciasQuery = incidenciasQuery.where('laboratorio_id', 'in', scope.laboratorioIds);
      ordenesQuery = ordenesQuery.where('laboratorio_id', 'in', scope.laboratorioIds);
      labsQuery = labsQuery.where('id', 'in', scope.laboratorioIds);
    }

    const [activos, incidencias, ordenes, labs] = await Promise.all([
      activosQuery.execute(),
      incidenciasQuery.execute(),
      ordenesQuery.execute(),
      labsQuery.execute()
    ]);

    const activosVigentes = activos.filter((a) => a.situacion_patrimonial !== 'DE_BAJA');
    const activosOperativos = activosVigentes.filter(
      (a) => a.condicion_tecnica === 'OPERATIVO'
    ).length;
    const activosInoperativos = activosVigentes.filter(
      (a) => a.condicion_tecnica === 'EN_FALLA'
    ).length;
    const incidenciasAbiertas = incidencias.filter(
      (i) => i.estado !== 'CERRADA' && i.estado !== 'CANCELADA'
    ).length;
    const ordenesPreventivasPendientes = ordenes.filter(
      (o) => o.estado === 'PROGRAMADO' || o.estado === 'EN_EJECUCION'
    ).length;
    const laboratoriosOperativos = labs.filter((l) => l.esta_activo).length;

    return {
      totalActivos: activosVigentes.length,
      activosOperativos,
      activosInoperativos,
      incidenciasAbiertas,
      ordenesPreventivasPendientes,
      laboratoriosOperativos,
      generadoEn: new Date().toISOString()
    };
  }

  async findAssetScope(activoId: string): Promise<{ id: string; laboratorioId: string } | null> {
    const row = await this.database.db
      .selectFrom('activos')
      .select(['id', 'laboratorio_id'])
      .where('id', '=', activoId)
      .executeTakeFirst();

    return row ? { id: row.id, laboratorioId: row.laboratorio_id } : null;
  }

  async getAssetTimeline(activoId: string, limit = 100) {
    return this.database.db
      .selectFrom('eventos_dominio')
      .select([
        'id',
        'entidad',
        'entidad_id',
        'tipo_evento',
        'estado_previo',
        'estado_nuevo',
        'motivo',
        'datos',
        'usuario_id',
        'actor_sistema',
        'ocurrido_en'
      ])
      .where('entidad', '=', 'ACTIVO')
      .where('entidad_id', '=', activoId)
      .orderBy('ocurrido_en', 'desc')
      .limit(limit)
      .execute();
  }

  async findLabOrThrow(laboratorioId: string) {
    const lab = await this.database.db
      .selectFrom('laboratorios')
      .select(['id', 'codigo_sala', 'nombre_lab', 'escuela_id', 'capacidad_puestos', 'esta_activo'])
      .where('id', '=', laboratorioId)
      .executeTakeFirst();

    if (!lab) {
      throw new NotFoundException(`Laboratorio ${laboratorioId} no encontrado`);
    }
    return lab;
  }

  async getLabLayout2D(laboratorioId: string) {
    await this.findLabOrThrow(laboratorioId);
    return this.database.db
      .selectFrom('puestos_trabajo')
      .select([
        'id',
        'laboratorio_id',
        'codigo_puesto',
        'etiqueta',
        'coordenada_x_2d',
        'coordenada_y_2d',
        'condicion',
        'version'
      ])
      .where('laboratorio_id', '=', laboratorioId)
      .orderBy('codigo_puesto', 'asc')
      .execute();
  }

  async upsertLabLayout2D(
    trx: Transaction<Database>,
    laboratorioId: string,
    puestos: LabLayoutPuestoInput[]
  ) {
    for (const puesto of puestos) {
      if (puesto.id) {
        const updated = await trx
          .updateTable('puestos_trabajo')
          .set((eb) => ({
            codigo_puesto: puesto.codigoPuesto,
            etiqueta: puesto.etiqueta ?? null,
            coordenada_x_2d: puesto.coordenadaX2d,
            coordenada_y_2d: puesto.coordenadaY2d,
            condicion: puesto.condicion ?? 'HABILITADO',
            version: eb('version', '+', 1)
          }))
          .where('id', '=', puesto.id)
          .where('laboratorio_id', '=', laboratorioId)
          .returningAll()
          .executeTakeFirst();

        if (updated) {
          continue;
        }
      }

      const existing = await trx
        .selectFrom('puestos_trabajo')
        .select(['id'])
        .where('laboratorio_id', '=', laboratorioId)
        .where('codigo_puesto', '=', puesto.codigoPuesto)
        .executeTakeFirst();

      if (existing) {
        await trx
          .updateTable('puestos_trabajo')
          .set((eb) => ({
            etiqueta: puesto.etiqueta ?? null,
            coordenada_x_2d: puesto.coordenadaX2d,
            coordenada_y_2d: puesto.coordenadaY2d,
            condicion: puesto.condicion ?? 'HABILITADO',
            version: eb('version', '+', 1)
          }))
          .where('id', '=', existing.id)
          .returningAll()
          .executeTakeFirstOrThrow();
      } else {
        await trx
          .insertInto('puestos_trabajo')
          .values({
            laboratorio_id: laboratorioId,
            codigo_puesto: puesto.codigoPuesto,
            etiqueta: puesto.etiqueta ?? null,
            coordenada_x_2d: puesto.coordenadaX2d,
            coordenada_y_2d: puesto.coordenadaY2d,
            condicion: puesto.condicion ?? 'HABILITADO'
          })
          .returningAll()
          .executeTakeFirstOrThrow();
      }
    }

    return trx
      .selectFrom('puestos_trabajo')
      .selectAll()
      .where('laboratorio_id', '=', laboratorioId)
      .orderBy('codigo_puesto', 'asc')
      .execute();
  }

  async computeSchoolIndicators(escuelaId: string): Promise<Record<string, unknown>> {
    const db = this.database.db;
    const escuela = await db
      .selectFrom('escuelas')
      .select(['id', 'codigo_oficial', 'nombre', 'facultad_id'])
      .where('id', '=', escuelaId)
      .executeTakeFirst();

    if (!escuela) {
      throw new NotFoundException(`Escuela ${escuelaId} no encontrada`);
    }

    const labs = await db
      .selectFrom('laboratorios')
      .select(['id', 'esta_activo', 'capacidad_puestos'])
      .where('escuela_id', '=', escuelaId)
      .execute();

    const labIds = labs.map((l) => l.id);
    if (labIds.length === 0) {
      return {
        escuelaCodigo: escuela.codigo_oficial,
        escuelaNombre: escuela.nombre,
        totalLaboratorios: 0,
        laboratoriosOperativos: 0,
        aforoTotal: 0,
        totalActivos: 0,
        activosOperativos: 0,
        porcentajeOperatividad: 0,
        incidenciasResueltasOCerradas: 0,
        incidenciasTotales: 0
      };
    }

    const [activos, incidencias] = await Promise.all([
      db
        .selectFrom('activos')
        .select(['id', 'condicion_tecnica', 'situacion_patrimonial'])
        .where('laboratorio_id', 'in', labIds)
        .execute(),
      db
        .selectFrom('tickets_incidencia')
        .select(['id', 'estado'])
        .where('laboratorio_id', 'in', labIds)
        .execute()
    ]);

    const activosVigentes = activos.filter((a) => a.situacion_patrimonial !== 'DE_BAJA');
    const operativos = activosVigentes.filter((a) => a.condicion_tecnica === 'OPERATIVO').length;
    const porcentajeOperatividad =
      activosVigentes.length > 0
        ? Math.round((operativos / activosVigentes.length) * 10000) / 100
        : 0;

    return {
      escuelaCodigo: escuela.codigo_oficial,
      escuelaNombre: escuela.nombre,
      totalLaboratorios: labs.length,
      laboratoriosOperativos: labs.filter((l) => l.esta_activo).length,
      aforoTotal: labs.reduce((acc, l) => acc + l.capacidad_puestos, 0),
      totalActivos: activosVigentes.length,
      activosOperativos: operativos,
      porcentajeOperatividad,
      incidenciasResueltasOCerradas: incidencias.filter(
        (i) => i.estado === 'RESUELTA' || i.estado === 'CERRADA'
      ).length,
      incidenciasTotales: incidencias.length
    };
  }

  async listDossiers(filters: { escuelaId?: string; estandar?: string }) {
    let query = this.database.db
      .selectFrom('dossiers_acreditacion')
      .selectAll()
      .orderBy('generado_en', 'desc');

    if (filters.escuelaId) {
      query = query.where('escuela_id', '=', filters.escuelaId);
    }
    if (filters.estandar) {
      query = query.where(
        'estandar',
        '=',
        filters.estandar as 'SUNEDU' | 'ICACIT' | 'AMBOS'
      );
    }

    return query.execute();
  }

  async insertDossier(
    trx: Transaction<Database>,
    values: {
      escuela_id: string;
      periodo_academico: string;
      estandar: 'SUNEDU' | 'ICACIT' | 'AMBOS';
      resumen_indicadores: Record<string, unknown>;
      hash_integridad: string;
      generado_por_id: string;
    }
  ) {
    return trx
      .insertInto('dossiers_acreditacion')
      .values(values)
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async getPublicStatistics(): Promise<{
    totalLaboratoriosOperativos: number;
    totalActivosOperativos: number;
    aforoInstitucionalTotal: number;
    actualizadoEn: string;
  }> {
    const db = this.database.db;
    const [labs, activos] = await Promise.all([
      db.selectFrom('laboratorios').select(['id', 'esta_activo', 'capacidad_puestos']).execute(),
      db
        .selectFrom('activos')
        .select(['id', 'condicion_tecnica', 'situacion_patrimonial'])
        .execute()
    ]);

    const labsOperativos = labs.filter((l) => l.esta_activo);
    const activosOperativos = activos.filter(
      (a) => a.situacion_patrimonial !== 'DE_BAJA' && a.condicion_tecnica === 'OPERATIVO'
    );

    return {
      totalLaboratoriosOperativos: labsOperativos.length,
      totalActivosOperativos: activosOperativos.length,
      aforoInstitucionalTotal: labsOperativos.reduce((acc, l) => acc + l.capacidad_puestos, 0),
      actualizadoEn: new Date().toISOString()
    };
  }

  async getPublicLaboratories() {
    return this.database.db
      .selectFrom('laboratorios')
      .select([
        'id',
        'codigo_sala',
        'nombre_lab',
        'pabellon',
        'piso',
        'capacidad_puestos',
        'esta_activo'
      ])
      .orderBy('codigo_sala', 'asc')
      .execute();
  }
}
