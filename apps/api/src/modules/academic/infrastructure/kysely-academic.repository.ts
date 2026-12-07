import { Injectable, NotFoundException } from '@nestjs/common';
import type { Transaction } from 'kysely';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import type { Database } from '../../../infrastructure/database/database.types';

@Injectable()
export class KyselyAcademicRepository {
  constructor(private readonly database: DatabaseService) {}

  async findLabOrThrow(laboratorioId: string) {
    const lab = await this.database.db
      .selectFrom('laboratorios')
      .select(['id', 'codigo_sala', 'nombre_lab', 'esta_activo'])
      .where('id', '=', laboratorioId)
      .executeTakeFirst();

    if (!lab) {
      throw new NotFoundException(`Laboratorio ${laboratorioId} no encontrado`);
    }
    return lab;
  }

  async listLabWorkstations(laboratorioId: string) {
    await this.findLabOrThrow(laboratorioId);
    return this.database.db
      .selectFrom('puestos_trabajo')
      .selectAll()
      .where('laboratorio_id', '=', laboratorioId)
      .orderBy('codigo_puesto', 'asc')
      .execute();
  }

  async listPracticeGroups(filters: {
    laboratorioId?: string;
    periodoAcademico?: string;
    allowedLabIds?: string[];
  }) {
    let query = this.database.db
      .selectFrom('grupos_practica')
      .selectAll()
      .orderBy('periodo_academico', 'desc')
      .orderBy('codigo_asignatura', 'asc');

    if (filters.laboratorioId) {
      query = query.where('laboratorio_id', '=', filters.laboratorioId);
    } else if (filters.allowedLabIds && filters.allowedLabIds.length > 0) {
      query = query.where('laboratorio_id', 'in', filters.allowedLabIds);
    }

    if (filters.periodoAcademico) {
      query = query.where('periodo_academico', '=', filters.periodoAcademico);
    }

    return query.execute();
  }

  async findPracticeGroupOrThrow(grupoId: string) {
    const grupo = await this.database.db
      .selectFrom('grupos_practica')
      .selectAll()
      .where('id', '=', grupoId)
      .executeTakeFirst();

    if (!grupo) {
      throw new NotFoundException(`Grupo de práctica ${grupoId} no encontrado`);
    }
    return grupo;
  }

  async findWorkstationOrThrow(puestoId: string) {
    const puesto = await this.database.db
      .selectFrom('puestos_trabajo')
      .selectAll()
      .where('id', '=', puestoId)
      .executeTakeFirst();

    if (!puesto) {
      throw new NotFoundException(`Puesto de trabajo ${puestoId} no encontrado`);
    }
    return puesto;
  }

  async findEnrollmentConflict(
    trx: Transaction<Database>,
    grupoId: string,
    puestoId: string,
    codigoEstudiante: string
  ) {
    const byPuesto = await trx
      .selectFrom('matriculas_puesto_grupo')
      .select(['id'])
      .where('grupo_id', '=', grupoId)
      .where('puesto_id', '=', puestoId)
      .executeTakeFirst();

    if (byPuesto) {
      return 'El puesto de trabajo ya está asignado a otro estudiante en este grupo';
    }

    const byStudent = await trx
      .selectFrom('matriculas_puesto_grupo')
      .select(['id'])
      .where('grupo_id', '=', grupoId)
      .where('codigo_estudiante', '=', codigoEstudiante)
      .executeTakeFirst();

    if (byStudent) {
      return 'El estudiante ya tiene un puesto asignado en este grupo';
    }

    return null;
  }

  async insertEnrollment(
    trx: Transaction<Database>,
    values: {
      grupo_id: string;
      puesto_id: string;
      codigo_estudiante: string;
      nombre_estudiante: string;
      asignado_por_id: string;
    }
  ) {
    return trx
      .insertInto('matriculas_puesto_grupo')
      .values(values)
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async listPracticeSessions(filters: {
    laboratorioId?: string;
    estado?: 'ABIERTA' | 'CERRADA';
    allowedLabIds?: string[];
  }) {
    let query = this.database.db
      .selectFrom('sesiones_practica')
      .selectAll()
      .orderBy('abierta_en', 'desc');

    if (filters.laboratorioId) {
      query = query.where('laboratorio_id', '=', filters.laboratorioId);
    } else if (filters.allowedLabIds && filters.allowedLabIds.length > 0) {
      query = query.where('laboratorio_id', 'in', filters.allowedLabIds);
    }

    if (filters.estado) {
      query = query.where('estado', '=', filters.estado);
    }

    return query.execute();
  }

  async findSessionOrThrow(sesionId: string, trx?: Transaction<Database>) {
    const runner = trx ?? this.database.db;
    const sesion = await runner
      .selectFrom('sesiones_practica')
      .selectAll()
      .where('id', '=', sesionId)
      .executeTakeFirst();

    if (!sesion) {
      throw new NotFoundException(`Sesión de práctica ${sesionId} no encontrada`);
    }
    return sesion;
  }

  async insertSession(
    trx: Transaction<Database>,
    values: {
      grupo_id: string;
      laboratorio_id: string;
      tema_practica: string;
      guia_practica_codigo: string | null;
      abierta_por_id: string;
    }
  ) {
    return trx
      .insertInto('sesiones_practica')
      .values({
        ...values,
        estado: 'ABIERTA',
        asistencias_detalle: {}
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async closeSessionWithVersion(
    trx: Transaction<Database>,
    sesionId: string,
    expectedVersion: number,
    values: {
      asistencias_detalle: Record<string, unknown>;
      incidencias_observadas: string | null;
      cerrada_por_id: string;
      cerrada_en: string;
      hash_bitacora: string;
    }
  ) {
    return trx
      .updateTable('sesiones_practica')
      .set((eb) => ({
        estado: 'CERRADA',
        asistencias_detalle: values.asistencias_detalle,
        incidencias_observadas: values.incidencias_observadas,
        cerrada_por_id: values.cerrada_por_id,
        cerrada_en: values.cerrada_en,
        hash_bitacora: values.hash_bitacora,
        version: eb('version', '+', 1)
      }))
      .where('id', '=', sesionId)
      .where('version', '=', expectedVersion)
      .where('estado', '=', 'ABIERTA')
      .returningAll()
      .executeTakeFirst();
  }
}
