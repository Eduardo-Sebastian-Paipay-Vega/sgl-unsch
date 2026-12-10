import { ConflictException, Injectable, NotFoundException, PreconditionFailedException } from '@nestjs/common';
import type { PaginatedResult, UserAccountStatus, UserProfileDto, UserRole } from '@sgl-unsch/contracts';
import type { AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { parsePagination } from '../../../common/http/pagination';
import { hashPassword } from '../../../common/security/password-hasher';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import { AuditWriterService } from '../../integrity/application/audit-writer.service';
import { assertValidRolesAndScopes, normalizeEmailLower } from '../domain/identity.policies';
import { KyselyIdentityRepository } from '../infrastructure/kysely-identity.repository';
import { AuthService } from './auth.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly dbService: DatabaseService,
    private readonly repo: KyselyIdentityRepository,
    private readonly auditWriter: AuditWriterService,
    private readonly authService: AuthService
  ) {}

  async listUsers(query: { estadoCuenta?: UserAccountStatus; page?: number; pageSize?: number }): Promise<PaginatedResult<UserProfileDto>> {
    const { page, pageSize } = parsePagination(query.page, query.pageSize);
    const { items, total } = await this.repo.listUsers({ estadoCuenta: query.estadoCuenta, page, pageSize });
    const profiles = await Promise.all(
      items.map(async (u) => {
        const { roles, scope } = await this.repo.getUserRolesAndScope(u.id);
        return this.toProfile(u, roles, scope);
      })
    );
    return { items: profiles, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
  }

  async getUserById(id: string): Promise<UserProfileDto> {
    const user = await this.repo.findUserById(id);
    if (!user) throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'Usuario no encontrado' });
    const { roles, scope } = await this.repo.getUserRolesAndScope(id);
    return this.toProfile(user, roles, scope);
  }

  async createUser(
    actor: AuthenticatedSessionUser,
    dto: {
      email: string;
      password: string;
      nombreCompleto: string;
      dni?: string | null;
      codigoUniversitario?: string | null;
      roles: UserRole[];
      ambitos: { facultadId?: string; escuelaId?: string; laboratorioId?: string }[];
    }
  ): Promise<UserProfileDto> {
    assertValidRolesAndScopes(dto.roles, dto.ambitos);
    const email = normalizeEmailLower(dto.email);
    const passwordHash = await hashPassword(dto.password);

    return this.dbService.transaction(async (trx) => {
      try {
        const created = await this.repo.createUser(trx, {
          tenantId: actor.scope?.tenantId,
          email,
          passwordHash,
          nombreCompleto: dto.nombreCompleto.trim(),
          dni: dto.dni ?? null,
          codigoUniversitario: dto.codigoUniversitario ?? null,
          roles: dto.roles,
          ambitos: dto.ambitos,
          asignadoPorId: actor.id
        });
        await this.auditWriter.record(trx, {
          usuarioId: actor.id,
          accion: 'CREATE_USER',
          entidad: 'USUARIO',
          entidadId: created.id,
          detalles: { roles: dto.roles }
        });
        return this.toProfile(created, dto.roles, {
          tenantId: actor.scope?.tenantId,
          facultadIds: dto.ambitos.map((a) => a.facultadId).filter((v): v is string => Boolean(v)),
          escuelaIds: dto.ambitos.map((a) => a.escuelaId).filter((v): v is string => Boolean(v)),
          laboratorioIds: dto.ambitos.map((a) => a.laboratorioId).filter((v): v is string => Boolean(v))
        });
      } catch (err) {
        if ((err as { code?: string }).code === '23505') {
          throw new ConflictException({ code: 'DUPLICATE_EMAIL', message: 'El correo institucional ya está registrado' });
        }
        throw err;
      }
    });
  }

  async updateUser(
    actor: AuthenticatedSessionUser,
    id: string,
    version: number,
    patch: { nombreCompleto?: string; dni?: string | null; codigoUniversitario?: string | null }
  ): Promise<UserProfileDto> {
    const updated = await this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findUserById(id);
      if (!existing) throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'Usuario no encontrado' });
      const row = await this.repo.updateUserOptimistic(trx, id, version, patch);
      if (!row) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'UPDATE_USER',
        entidad: 'USUARIO',
        entidadId: id,
        detalles: { fields: Object.keys(patch) }
      });
      return row;
    });
    const { roles, scope } = await this.repo.getUserRolesAndScope(id);
    return this.toProfile(updated, roles, scope);
  }

  async changeUserStatus(
    actor: AuthenticatedSessionUser,
    id: string,
    version: number,
    estadoCuenta: UserAccountStatus
  ): Promise<UserProfileDto> {
    const updated = await this.dbService.transaction(async (trx) => {
      const existing = await this.repo.findUserById(id);
      if (!existing) throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'Usuario no encontrado' });
      const row = await this.repo.updateUserStatusOptimistic(trx, id, version, estadoCuenta);
      if (!row) throw new PreconditionFailedException({ code: 'PRECONDITION_FAILED', message: 'Conflicto de versión If-Match' });
      await this.auditWriter.record(trx, {
        usuarioId: actor.id,
        accion: 'CHANGE_USER_STATUS',
        entidad: 'USUARIO',
        entidadId: id,
        detalles: { estadoAnterior: existing.estado_cuenta, estadoNuevo: estadoCuenta }
      });
      return row;
    });

    if (estadoCuenta !== ('ACTIVO' as UserAccountStatus)) {
      // RN-SEG-15: revocación inmediata en Redis.
      await this.authService.revokeAllUserSessions(id);
    }

    const { roles, scope } = await this.repo.getUserRolesAndScope(id);
    return this.toProfile(updated, roles, scope);
  }

  private toProfile(
    u: NonNullable<Awaited<ReturnType<KyselyIdentityRepository['findUserById']>>>,
    roles: UserRole[],
    scope: UserProfileDto['scope']
  ): UserProfileDto {
    return {
      id: u.id,
      email: u.email,
      nombreCompleto: u.nombre_completo,
      dni: u.dni,
      codigoUniversitario: u.codigo_universitario,
      roles,
      scope,
      estadoCuenta: u.estado_cuenta as UserAccountStatus,
      estaActivo: u.estado_cuenta === 'ACTIVO',
      version: u.version,
      ultimoAcceso: u.ultimo_acceso ? u.ultimo_acceso.toISOString() : null
    };
  }
}
