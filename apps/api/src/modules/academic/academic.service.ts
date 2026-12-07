import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { UserRole } from '@sgl-unsch/contracts';
import type { Transaction } from 'kysely';
import type { AuthenticatedSessionUser } from '../../common/decorators/current-user.decorator';
import { formatEtag, parseIfMatchVersion } from '../../common/http/etag';
import { DatabaseService } from '../../infrastructure/database/database.service';
import type { Database } from '../../infrastructure/database/database.types';
import { AssetsService } from '../assets/assets.service';
import { AuditWriterService } from '../integrity/application/audit-writer.service';
import { IdempotencyService } from '../integrity/application/idempotency.service';
import { assertSessionOpen, computeSessionLogbookHash } from './domain/academic.policies';
import { KyselyAcademicRepository } from './infrastructure/kysely-academic.repository';
import {
  CloseSessionBodyDto,
  CreateEnrollmentBodyDto,
  DispatchSessionSupplyDto,
  ListGroupsQueryDto,
  ListSessionsQueryDto,
  OpenSessionBodyDto
} from './presentation/academic.dtos';

@Injectable()
export class AcademicService {
  constructor(
    private readonly repository: KyselyAcademicRepository,
    private readonly database: DatabaseService,
    private readonly auditWriter: AuditWriterService,
    private readonly idempotency: IdempotencyService,
    private readonly assetsService: AssetsService
  ) {}

  private assertLabScope(user: AuthenticatedSessionUser, laboratorioId: string): void {
    if (user.roles.includes(UserRole.ADMIN)) {
      return;
    }
    const labIds = user.scope.laboratorioIds ?? [];
    if (labIds.length > 0 && !labIds.includes(laboratorioId)) {
      throw new ForbiddenException('Laboratorio fuera del alcance del usuario');
    }
  }

  async listLabWorkstations(user: AuthenticatedSessionUser, laboratorioId: string) {
    this.assertLabScope(user, laboratorioId);
    return this.repository.listLabWorkstations(laboratorioId);
  }

  async listGroups(user: AuthenticatedSessionUser, query: ListGroupsQueryDto) {
    if (query.laboratorioId) {
      this.assertLabScope(user, query.laboratorioId);
    }
    return this.repository.listPracticeGroups({
      laboratorioId: query.laboratorioId,
      periodoAcademico: query.periodoAcademico,
      allowedLabIds: user.roles.includes(UserRole.ADMIN) ? undefined : user.scope.laboratorioIds
    });
  }

  async enrollStudentInWorkstation(
    user: AuthenticatedSessionUser,
    grupoId: string,
    dto: CreateEnrollmentBodyDto,
    idempotencyKey?: string
  ) {
    const grupo = await this.repository.findPracticeGroupOrThrow(grupoId);
    this.assertLabScope(user, grupo.laboratorio_id);

    const puesto = await this.repository.findWorkstationOrThrow(dto.puestoId);
    if (puesto.laboratorio_id !== grupo.laboratorio_id) {
      throw new ConflictException('El puesto de trabajo no pertenece al laboratorio del grupo');
    }
    if (puesto.condicion !== 'HABILITADO') {
      throw new ConflictException('El puesto de trabajo se encuentra INHABILITADO');
    }

    return this.database.transaction(async (trx: Transaction<Database>) => {
      const { body } = await this.idempotency.executeDurable(
        trx,
        {
          key: idempotencyKey,
          usuarioId: user.id,
          operacion: 'POST /academico/grupos/:id/matriculas',
          payload: { grupoId, ...dto },
          statusOnCreate: 201
        },
        async () => {
          const conflict = await this.repository.findEnrollmentConflict(
            trx,
            grupoId,
            dto.puestoId,
            dto.codigoEstudiante
          );
          if (conflict) {
            throw new ConflictException(conflict);
          }

          const matricula = await this.repository.insertEnrollment(trx, {
            grupo_id: grupoId,
            puesto_id: dto.puestoId,
            codigo_estudiante: dto.codigoEstudiante,
            nombre_estudiante: dto.nombreEstudiante,
            asignado_por_id: user.id
          });

          await this.auditWriter.record(trx, {
            usuarioId: user.id,
            entidad: 'matriculas_puesto_grupo',
            entidadId: matricula.id,
            accion: 'MATRICULAR_PUESTO_PRACTICA',
            detalles: {
              grupoId,
              puestoId: dto.puestoId,
              codigoEstudiante: dto.codigoEstudiante
            }
          });

          return matricula;
        }
      );

      return body;
    });
  }

  async listSessions(user: AuthenticatedSessionUser, query: ListSessionsQueryDto) {
    if (query.laboratorioId) {
      this.assertLabScope(user, query.laboratorioId);
    }
    return this.repository.listPracticeSessions({
      laboratorioId: query.laboratorioId,
      estado: query.estado,
      allowedLabIds: user.roles.includes(UserRole.ADMIN) ? undefined : user.scope.laboratorioIds
    });
  }

  async openSession(
    user: AuthenticatedSessionUser,
    dto: OpenSessionBodyDto,
    idempotencyKey?: string
  ) {
    const grupo = await this.repository.findPracticeGroupOrThrow(dto.grupoId);
    this.assertLabScope(user, grupo.laboratorio_id);

    return this.database.transaction(async (trx: Transaction<Database>) => {
      const { body } = await this.idempotency.executeDurable(
        trx,
        {
          key: idempotencyKey,
          usuarioId: user.id,
          operacion: 'POST /academico/sesiones/abrir',
          payload: dto,
          statusOnCreate: 201
        },
        async () => {
          const sesion = await this.repository.insertSession(trx, {
            grupo_id: grupo.id,
            laboratorio_id: grupo.laboratorio_id,
            tema_practica: dto.temaPractica,
            guia_practica_codigo: dto.guiaPracticaCodigo ?? null,
            abierta_por_id: user.id
          });

          await this.auditWriter.record(trx, {
            usuarioId: user.id,
            entidad: 'sesiones_practica',
            entidadId: sesion.id,
            accion: 'ABRIR_SESION_PRACTICA',
            detalles: {
              grupoId: grupo.id,
              laboratorioId: grupo.laboratorio_id,
              temaPractica: dto.temaPractica
            }
          });

          return {
            ...sesion,
            etag: formatEtag(sesion.version)
          };
        }
      );

      return body;
    });
  }

  async closeSession(
    user: AuthenticatedSessionUser,
    dto: CloseSessionBodyDto,
    ifMatchHeader?: string
  ) {
    return this.database.transaction(async (trx: Transaction<Database>) => {
      const sesion = await this.repository.findSessionOrThrow(dto.sesionId, trx);
      this.assertLabScope(user, sesion.laboratorio_id);
      assertSessionOpen(sesion.estado);

      const expectedVersion =
        ifMatchHeader !== undefined ? parseIfMatchVersion(ifMatchHeader) : sesion.version;
      if (expectedVersion !== sesion.version) {
        throw new ConflictException('Conflicto de concurrencia optimista (ETag) en la sesión');
      }

      const cerradaEnIso = new Date().toISOString();
      const rawAsistencias = sesion.asistencias_detalle;
      const asistenciasDetalle: Record<string, unknown> =
        dto.asistenciasDetalle ??
        (rawAsistencias && !Array.isArray(rawAsistencias) ? rawAsistencias : {});
      const incidenciasObservadas = dto.incidenciasObservadas ?? null;

      const hashBitacora = computeSessionLogbookHash({
        sesionId: sesion.id,
        grupoId: sesion.grupo_id,
        laboratorioId: sesion.laboratorio_id,
        temaPractica: sesion.tema_practica,
        asistenciasDetalle,
        incidenciasObservadas,
        cerradaPorId: user.id,
        cerradaEnIso
      });

      const closed = await this.repository.closeSessionWithVersion(
        trx,
        sesion.id,
        expectedVersion,
        {
          asistencias_detalle: asistenciasDetalle,
          incidencias_observadas: incidenciasObservadas,
          cerrada_por_id: user.id,
          cerrada_en: cerradaEnIso,
          hash_bitacora: hashBitacora
        }
      );

      if (!closed) {
        throw new ConflictException('No fue posible cerrar la sesión por cambio concurrente');
      }

      await this.auditWriter.record(trx, {
        usuarioId: user.id,
        entidad: 'sesiones_practica',
        entidadId: closed.id,
        accion: 'CERRAR_SESION_PRACTICA',
        detalles: {
          antes: { estado: sesion.estado, version: sesion.version },
          despues: { estado: closed.estado, hashBitacora, version: closed.version }
        }
      });

      return {
        ...closed,
        etag: formatEtag(closed.version)
      };
    });
  }

  async dispatchSessionSupply(
    user: AuthenticatedSessionUser,
    sesionId: string,
    dto: DispatchSessionSupplyDto,
    idempotencyKey?: string
  ) {
    return this.database.transaction(async (trx: Transaction<Database>) => {
      const sesion = await this.repository.findSessionOrThrow(sesionId, trx);
      this.assertLabScope(user, sesion.laboratorio_id);
      assertSessionOpen(sesion.estado);

      const { body } = await this.idempotency.executeDurable(
        trx,
        {
          key: idempotencyKey,
          usuarioId: user.id,
          operacion: 'POST /academico/sesiones/:id/despacho-insumos',
          payload: { sesionId, ...dto },
          statusOnCreate: 201
        },
        async () => {
          const movement = await this.assetsService.recordKardexInTrx(trx, user.id, {
            insumoId: dto.insumoId,
            tipoMovimiento: 'SALIDA',
            cantidad: dto.cantidad,
            loteCodigo: dto.loteCodigo,
            referenciaSesionId: sesionId,
            motivo: dto.motivo ?? `Despacho en sesión de práctica ${sesionId}`
          });

          if (!movement) {
            throw new ConflictException('No se pudo registrar el movimiento Kardex');
          }

          await this.auditWriter.record(trx, {
            usuarioId: user.id,
            entidad: 'sesiones_practica',
            entidadId: sesionId,
            accion: 'DESPACHAR_INSUMO_SESION',
            detalles: {
              insumoId: dto.insumoId,
              cantidad: dto.cantidad,
              kardexMovimientoId: movement.id
            }
          });

          return movement;
        }
      );

      return body;
    });
  }
}
