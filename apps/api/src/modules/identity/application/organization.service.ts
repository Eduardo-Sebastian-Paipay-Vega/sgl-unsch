import { ConflictException, Injectable, NotFoundException, PreconditionFailedException, UnprocessableEntityException } from '@nestjs/common';
import type { EnvironmentType, FacultyDto, LabCustodianDto, LaboratoryDto, SchoolDto } from '@sgl-unsch/contracts';
import type { AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { toDateOnly } from '../../../common/http/date-only';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import { AuditWriterService } from '../../integrity/application/audit-writer.service';
import { IdempotencyService } from '../../integrity/application/idempotency.service';
import { normalizeCodeUpper, resolveEffectiveLabCapacity } from '../domain/identity.policies';
import { KyselyIdentityRepository } from '../infrastructure/kysely-identity.repository';

@Injectable()
export class OrganizationService {
  constructor(
    private readonly dbService: DatabaseService,
    private readonly repo: KyselyIdentityRepository,
    private readonly auditWriter: AuditWriterService,
    private readonly idempotency: IdempotencyService
  ) {}

  async listFaculties(): Promise<FacultyDto[]> {
    const rows = await this.repo.listFaculties();
    return rows.map((r) => this.mapFaculty(r));
  }

  async createFaculty(
    actor: AuthenticatedSessionUser,
    dto: { codigoOficial: string; nombre: string },
    idempotencyKey?: string
  ): Promise<FacultyDto> {
    const codigo = normalizeCodeUpper(dto.codigoOficial);
    const { body } = await this.dbService.transaction(async (trx) =>
      this.idempotency.executeDurable(
        trx,
        { key: idempotencyKey, usuarioId: actor.id, operacion: 'CREATE_FACULTY', payload: { codigo, nombre: dto.nombre } },
        async () => {
          try {
            const created = await this.repo.createFaculty(trx, { codigoOficial: codigo, nombre: dto.nombre.trim() });
            await this.auditWriter.record(trx, {
              usuarioId: actor.id,
              accion: 'CREATE_FACULTY',
              entidad: 'FACULTAD',
              entidadId: created.id,
              detalles: { codigoOficial: created.codigo_oficial }
            });
            return this.mapFaculty(created) as unknown as Record<string, unknown>;
          } catch (err) {
            if ((err as { code?: string }).code === '23505') {
              throw new ConflictException({ code: 'DUPLICATE_FACULTY_CODE', message: `La facultad ${codigo} ya existe` });
            }
            throw err;
          }
        }
      )
    );
    return body as unknown as FacultyDto;
  }

  async updateFaculty(
    actor: AuthenticatedSessionUser,
    id: string,
    version: number,
    patch: { nombre?: string; estaActiva?: boolean }
  ): Promise<FacultyDto> {
    return this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findFacultyById(id);
      if (!existing) throw new NotFoundException({ code: 'FACULTY_NOT_FOUND', message: 'Facultad no encontrada' });
      const updated = await this.repo.updateFacultyOptimistic(trx, id, version, patch);
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'UPDATE_FACULTY',
        entidad: 'FACULTAD',
        entidadId: id,
        detalles: patch
      });
      return this.mapFaculty(updated);
    });
  }

  async listSchools(facultadId?: string): Promise<SchoolDto[]> {
    const rows = await this.repo.listSchools(facultadId);
    return rows.map((r) => this.mapSchool(r));
  }

  async createSchool(
    actor: AuthenticatedSessionUser,
    dto: { facultadId: string; codigoOficial: string; nombre: string }
  ): Promise<SchoolDto> {
    const codigo = normalizeCodeUpper(dto.codigoOficial);
    return this.dbService.transaction(async (trx) => {
      const faculty = await this.repo.findFacultyById(dto.facultadId);
      if (!faculty) throw new NotFoundException({ code: 'FACULTY_NOT_FOUND', message: 'Facultad no encontrada' });
      if (!faculty.esta_activa) {
        throw new UnprocessableEntityException({
          code: 'INACTIVE_PARENT_FACULTY',
          message: 'No se puede crear una escuela bajo una facultad inactiva'
        });
      }
      try {
        const created = await this.repo.createSchool(trx, {
          facultadId: dto.facultadId,
          codigoOficial: codigo,
          nombre: dto.nombre.trim()
        });
        await this.auditWriter.record(trx, {
          usuarioId: actor.id,
          accion: 'CREATE_SCHOOL',
          entidad: 'ESCUELA',
          entidadId: created.id,
          detalles: { codigoOficial: created.codigo_oficial, facultadId: dto.facultadId }
        });
        return this.mapSchool(created);
      } catch (err) {
        if ((err as { code?: string }).code === '23505') {
          throw new ConflictException({ code: 'DUPLICATE_SCHOOL_CODE', message: `La escuela ${codigo} ya existe` });
        }
        throw err;
      }
    });
  }

  async updateSchool(
    actor: AuthenticatedSessionUser,
    id: string,
    version: number,
    patch: { nombre?: string; estaActiva?: boolean }
  ): Promise<SchoolDto> {
    return this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findSchoolById(id);
      if (!existing) throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'Escuela no encontrada' });
      const updated = await this.repo.updateSchoolOptimistic(trx, id, version, patch);
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'UPDATE_SCHOOL',
        entidad: 'ESCUELA',
        entidadId: id,
        detalles: patch
      });
      return this.mapSchool(updated);
    });
  }

  async listLaboratories(actor: AuthenticatedSessionUser): Promise<LaboratoryDto[]> {
    const isAdmin = actor.roles.includes('ADMIN' as AuthenticatedSessionUser['roles'][number]);
    const rows = await this.repo.listLabs(isAdmin ? undefined : (actor.scope.laboratorioIds ?? []));
    return rows.map((r) => this.mapLab(r));
  }

  async getLaboratoryById(id: string): Promise<LaboratoryDto> {
    const row = await this.repo.findLabById(id);
    if (!row) throw new NotFoundException({ code: 'LAB_NOT_FOUND', message: 'Laboratorio no encontrado' });
    return this.mapLab(row);
  }

  async createLaboratory(
    actor: AuthenticatedSessionUser,
    dto: {
      escuelaId: string;
      codigoSala: string;
      nombreLab: string;
      pabellon: string;
      piso: string;
      tipoAmbiente: EnvironmentType;
      capacidadPuestos: number;
      esMultidisciplinario?: boolean;
      tipoLaboratorio?: string;
    }
  ): Promise<LaboratoryDto> {
    const codigoSala = normalizeCodeUpper(dto.codigoSala);
    const capacidad = resolveEffectiveLabCapacity(dto.tipoAmbiente, dto.capacidadPuestos);
    if (dto.tipoAmbiente === 'LABORATORIO' && capacidad <= 0) {
      throw new UnprocessableEntityException({
        code: 'INVALID_LAB_CAPACITY',
        message: 'Un LABORATORIO requiere capacidadPuestos mayor a 0 (RN-ORG-06, RN-ORG-09)'
      });
    }
    return this.dbService.transaction(async (trx) => {
      const school = await this.repo.findSchoolById(dto.escuelaId);
      if (!school) throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'Escuela no encontrada' });
      try {
        const created = await this.repo.createLab(trx, {
          escuelaId: dto.escuelaId,
          codigoSala,
          nombreLab: dto.nombreLab.trim(),
          pabellon: dto.pabellon.trim(),
          piso: dto.piso.trim(),
          tipoAmbiente: dto.tipoAmbiente,
          capacidadPuestos: capacidad,
          esMultidisciplinario: dto.esMultidisciplinario ?? false,
          tipoLaboratorio: dto.tipoLaboratorio ?? null
        });
        await this.auditWriter.record(trx, {
          usuarioId: actor.id,
          accion: 'CREATE_LABORATORY',
          entidad: 'LABORATORIO',
          entidadId: created.id,
          detalles: { codigoSala, tipoAmbiente: dto.tipoAmbiente }
        });
        await this.auditWriter.recordDomainEvent(trx, {
          entidad: 'LABORATORIO',
          entidadId: created.id,
          tipoEvento: 'CREACION_AMBIENTE',
          estadoNuevo: created.tipo_ambiente,
          usuarioId: actor.id
        });
        return this.mapLab(created);
      } catch (err) {
        if ((err as { code?: string }).code === '23505') {
          throw new ConflictException({
            code: 'DUPLICATE_LAB_CODE',
            message: `El código de sala ${codigoSala} ya está registrado`
          });
        }
        throw err;
      }
    });
  }

  async updateLaboratory(
    actor: AuthenticatedSessionUser,
    id: string,
    version: number,
    patch: {
      nombreLab?: string;
      pabellon?: string;
      piso?: string;
      capacidadPuestos?: number;
      esMultidisciplinario?: boolean;
      estaActivo?: boolean;
    }
  ): Promise<LaboratoryDto> {
    return this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findLabById(id);
      if (!existing) throw new NotFoundException({ code: 'LAB_NOT_FOUND', message: 'Laboratorio no encontrado' });
      const effectiveCap =
        patch.capacidadPuestos !== undefined
          ? resolveEffectiveLabCapacity(existing.tipo_ambiente as EnvironmentType, patch.capacidadPuestos)
          : undefined;
      const updated = await this.repo.updateLabOptimistic(trx, id, version, {
        ...patch,
        capacidadPuestos: effectiveCap
      });
      if (!updated) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'UPDATE_LABORATORY',
        entidad: 'LABORATORIO',
        entidadId: id,
        detalles: patch
      });
      return this.mapLab(updated);
    });
  }

  async listCustodians(labId: string): Promise<LabCustodianDto[]> {
    const rows = await this.repo.listLabCustodians(labId);
    return rows.map((r) => ({
      id: r.id,
      laboratorioId: r.laboratorio_id,
      usuarioId: r.usuario_id,
      nombreCompleto: r.nombre_completo,
      documentoDesignacion: r.documento_designacion,
      esPrincipal: r.es_principal,
      fechaInicio: r.fecha_inicio instanceof Date ? r.fecha_inicio.toISOString().slice(0, 10) : String(r.fecha_inicio),
      fechaFin: r.fecha_fin ? (r.fecha_fin instanceof Date ? r.fecha_fin.toISOString().slice(0, 10) : String(r.fecha_fin)) : null
    }));
  }

  async assignCustodian(
    actor: AuthenticatedSessionUser,
    labId: string,
    dto: { usuarioId: string; documentoDesignacion: string; esPrincipal?: boolean }
  ): Promise<LabCustodianDto> {
    return this.dbService.transaction(async (trx) => {
      const lab = await this.repo.findLabById(labId);
      if (!lab) throw new NotFoundException({ code: 'LAB_NOT_FOUND', message: 'Laboratorio no encontrado' });
      const user = await this.repo.findUserById(dto.usuarioId);
      if (!user || user.estado_cuenta !== 'ACTIVO') {
        throw new UnprocessableEntityException({
          code: 'CUSTODIAN_USER_INACTIVE',
          message: 'El responsable designado debe tener cuenta ACTIVA'
        });
      }
      const created = await this.repo.assignCustodian(trx, {
        laboratorioId: labId,
        usuarioId: dto.usuarioId,
        documentoDesignacion: dto.documentoDesignacion.trim(),
        esPrincipal: dto.esPrincipal ?? true
      });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'ASSIGN_LAB_CUSTODIAN',
        entidad: 'LABORATORIO',
        entidadId: labId,
        detalles: { custodianUserId: dto.usuarioId, documento: dto.documentoDesignacion }
      });
      return {
        id: created.id,
        laboratorioId: created.laboratorio_id,
        usuarioId: created.usuario_id,
        documentoDesignacion: created.documento_designacion,
        esPrincipal: created.es_principal,
        fechaInicio: toDateOnly(created.fecha_inicio),
        fechaFin: created.fecha_fin ? toDateOnly(created.fecha_fin) : null
      };
    });
  }

  async removeCustodian(actor: AuthenticatedSessionUser, labId: string, usuarioId: string): Promise<{ ok: true }> {
    return this.dbService.transaction(async (trx) => {
      const assetsCount = await this.repo.countAssetsInLab(trx, labId);
      const remaining = await this.repo.countActiveCustodians(trx, labId, usuarioId);
      if (assetsCount > 0 && remaining === 0) {
        throw new UnprocessableEntityException({
          code: 'LAB_REQUIRES_ACTIVE_CUSTODIAN',
          message: 'Un laboratorio con activos no puede quedar sin custodio vigente (RN-ORG-07)'
        });
      }
      const closed = await this.repo.closeCustodian(trx, labId, usuarioId);
      if (!closed) throw new NotFoundException({ code: 'CUSTODIAN_NOT_FOUND', message: 'Designación vigente no encontrada' });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'REMOVE_LAB_CUSTODIAN',
        entidad: 'LABORATORIO',
        entidadId: labId,
        detalles: { custodianUserId: usuarioId }
      });
      return { ok: true };
    });
  }

  private mapFaculty(r: Awaited<ReturnType<KyselyIdentityRepository['listFaculties']>>[number]): FacultyDto {
    return {
      id: r.id,
      codigoOficial: r.codigo_oficial,
      nombre: r.nombre,
      estaActiva: r.esta_activa,
      version: r.version,
      creadoEn: r.creado_en instanceof Date ? r.creado_en.toISOString() : String(r.creado_en),
      actualizadoEn: r.actualizado_en instanceof Date ? r.actualizado_en.toISOString() : String(r.actualizado_en)
    };
  }

  private mapSchool(r: Awaited<ReturnType<KyselyIdentityRepository['listSchools']>>[number]): SchoolDto {
    return {
      id: r.id,
      facultadId: r.facultad_id,
      codigoOficial: r.codigo_oficial,
      nombre: r.nombre,
      estaActiva: r.esta_activa,
      version: r.version,
      creadoEn: r.creado_en instanceof Date ? r.creado_en.toISOString() : String(r.creado_en),
      actualizadoEn: r.actualizado_en instanceof Date ? r.actualizado_en.toISOString() : String(r.actualizado_en)
    };
  }

  private mapLab(r: Awaited<ReturnType<KyselyIdentityRepository['listLabs']>>[number]): LaboratoryDto {
    return {
      id: r.id,
      escuelaId: r.escuela_id,
      codigoSala: r.codigo_sala,
      nombreLab: r.nombre_lab,
      pabellon: r.pabellon,
      piso: r.piso,
      tipoAmbiente: r.tipo_ambiente as EnvironmentType,
      capacidadPuestos: r.capacidad_puestos,
      esMultidisciplinario: r.es_multidisciplinario,
      tipoLaboratorio: r.tipo_laboratorio,
      estaActivo: r.esta_activo,
      version: r.version,
      creadoEn: r.creado_en instanceof Date ? r.creado_en.toISOString() : String(r.creado_en),
      actualizadoEn: r.actualizado_en instanceof Date ? r.actualizado_en.toISOString() : String(r.actualizado_en)
    };
  }
}
