import { randomBytes } from 'node:crypto';
import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException
} from '@nestjs/common';
import {
  UserRole,
  type LoginResponseDto,
  type PublicTenantContextDto,
  type UserAccountStatus,
  type UserProfileDto
} from '@sgl-unsch/contracts';
import type { Request, Response } from 'express';
import { APP_CONFIG } from '../../../config/config.module';
import type { AppConfig } from '../../../config/env.schema';
import { clearAuthCookies, setAuthCookies } from '../../../common/http/cookies';
import { hashPassword, verifyPassword } from '../../../common/security/password-hasher';
import type { AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import {
  DEFAULT_TENANT_ID,
  extractTenantSubdomain,
  type TenantExecutionContext,
  type TenantScopeMode
} from '../../../infrastructure/database/tenant-context';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { SessionStoreService } from '../../../infrastructure/session/session-store.service';
import { AuditWriterService } from '../../integrity/application/audit-writer.service';
import { KyselyIdentityRepository } from '../infrastructure/kysely-identity.repository';
import { normalizeEmailLower } from '../domain/identity.policies';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 900; // 15 min (RN-SEG-05)
const SESSION_IDLE_SECONDS = 1_800; // 30 min (C-23)
const SESSION_MAX_AGE_SECONDS = 3_600; // 60 min (C-23)

@Injectable()
export class AuthService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly dbService: DatabaseService,
    private readonly repo: KyselyIdentityRepository,
    private readonly redis: RedisService,
    private readonly auditWriter: AuditWriterService,
    @Optional() private readonly sessionStore?: SessionStoreService
  ) {}

  private withLookup<T>(fn: () => Promise<T>): Promise<T> {
    return typeof this.dbService.withSystemLookup === 'function' ? this.dbService.withSystemLookup(fn) : fn();
  }

  private runInTenant<T>(ctx: TenantExecutionContext, fn: () => Promise<T>): Promise<T> {
    return typeof this.dbService.runWithTenantContext === 'function' ? this.dbService.runWithTenantContext(ctx, fn) : fn();
  }

  async resolvePublicTenant(req: Request, explicitSubdomain?: string): Promise<PublicTenantContextDto> {
    const rawHost = typeof req.header === 'function' ? (req.header('x-forwarded-host') ?? req.header('host')) : undefined;
    const rawSubHeader = typeof req.header === 'function' ? req.header('x-tenant-subdomain') : undefined;
    const subdomain = explicitSubdomain
      ? extractTenantSubdomain(undefined, explicitSubdomain)
      : extractTenantSubdomain(rawHost, rawSubHeader);

    const tenant = await this.withLookup(async () => {
      if (subdomain && typeof this.repo.findTenantBySubdomain === 'function') {
        const found = await this.repo.findTenantBySubdomain(subdomain);
        if (!found) {
          throw new NotFoundException({
            code: 'TENANT_SUBDOMAIN_NOT_FOUND',
            message: `No existe un portal activo configurado para el subdominio "${subdomain}"`
          });
        }
        return found;
      }
      if (typeof this.repo.findTenantById === 'function') {
        return this.repo.findTenantById(DEFAULT_TENANT_ID);
      }
      return undefined;
    });

    if (!tenant) {
      return {
        id: DEFAULT_TENANT_ID,
        slug: 'unsch',
        nombre: 'Universidad Nacional de San Cristóbal de Huamanga',
        tipoTenant: 'INSTITUCION',
        subdominio: 'unsch',
        parentTenantId: null,
        dominioInstitucional: 'unsch.edu.pe',
        configuracion: {}
      };
    }

    return {
      id: tenant.id,
      slug: tenant.slug,
      nombre: tenant.nombre,
      tipoTenant: tenant.tipo_tenant,
      subdominio: tenant.subdominio,
      parentTenantId: tenant.parent_tenant_id,
      dominioInstitucional: tenant.dominio_institucional,
      configuracion: tenant.configuracion ?? {}
    };
  }

  async login(
    emailRaw: string,
    password: string,
    req: Request & { id?: unknown },
    res: Response
  ): Promise<LoginResponseDto> {
    const email = normalizeEmailLower(emailRaw);
    const lockKey = `auth:lock:${email}`;
    const attemptsKey = `auth:attempts:${email}`;

    const isLocked = this.sessionStore
      ? await this.sessionStore.isAccountLocked(email)
      : this.redis.isConfigured && Boolean(await this.redis.getJson<{ lockedAt: number }>(lockKey));
    if (isLocked) {
      res.setHeader('Retry-After', String(LOCKOUT_SECONDS));
      throw new HttpException(
        { code: 'AUTH_ACCOUNT_LOCKED', message: 'Cuenta bloqueada temporalmente por intentos fallidos' },
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    const user = await this.withLookup(() => this.repo.findUserByEmail(email));
    const valid = user ? await verifyPassword(password, user.password_hash) : false;

    if (!user || !valid) {
      if (this.sessionStore) {
        const { locked } = await this.sessionStore.recordFailedAttempt(email);
        if (locked) {
          res.setHeader('Retry-After', String(LOCKOUT_SECONDS));
          throw new HttpException(
            { code: 'AUTH_ACCOUNT_LOCKED', message: 'Demasiados intentos fallidos; reintente en 15 minutos' },
            HttpStatus.TOO_MANY_REQUESTS
          );
        }
      } else if (this.redis.isConfigured) {
        const attempts = await this.redis.incrWithTtl(attemptsKey, LOCKOUT_SECONDS).catch(() => 0);
        if (attempts >= MAX_LOGIN_ATTEMPTS) {
          await this.redis.setJson(lockKey, { lockedAt: Date.now() }, LOCKOUT_SECONDS).catch(() => undefined);
          res.setHeader('Retry-After', String(LOCKOUT_SECONDS));
          throw new HttpException(
            { code: 'AUTH_ACCOUNT_LOCKED', message: 'Demasiados intentos fallidos; reintente en 15 minutos' },
            HttpStatus.TOO_MANY_REQUESTS
          );
        }
      }
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: 'Credenciales inválidas' });
    }

    if (user.estado_cuenta !== 'ACTIVO') {
      throw new ForbiddenException({
        code: 'ACCOUNT_INACTIVE',
        message: `La cuenta se encuentra en estado ${user.estado_cuenta}`
      });
    }

    const userTenantId = (user as { tenant_id?: string }).tenant_id;
    const { roles, scope } = await this.withLookup(() => this.repo.getUserRolesAndScope(user.id, userTenantId));

    const requestedSubdomain = extractTenantSubdomain(
      typeof req.header === 'function' ? (req.header('x-forwarded-host') ?? req.header('host')) : undefined,
      typeof req.header === 'function' ? req.header('x-tenant-subdomain') : undefined
    );
    if (requestedSubdomain && typeof this.repo.findTenantBySubdomain === 'function') {
      const requestedTenant = await this.withLookup(() => this.repo.findTenantBySubdomain(requestedSubdomain));
      if (!requestedTenant) {
        throw new NotFoundException({
          code: 'TENANT_SUBDOMAIN_NOT_FOUND',
          message: `No existe un portal activo para el subdominio "${requestedSubdomain}"`
        });
      }
      const isGlobalAdmin = roles.includes(UserRole.ADMIN) && scope.tenantTipo === 'INSTITUCION';
      const allowedIds = scope.allowedTenantIds ?? (scope.tenantId ? [scope.tenantId] : []);
      const hasSubdomainAccess =
        isGlobalAdmin || scope.tenantId === requestedTenant.id || allowedIds.includes(requestedTenant.id);
      if (!hasSubdomainAccess) {
        throw new ForbiddenException({
          code: 'TENANT_SUBDOMAIN_MISMATCH',
          message: `Su cuenta no pertenece al portal de ${requestedTenant.nombre}`
        });
      }
    }

    const sid = randomBytes(32).toString('hex');
    const csrfToken = randomBytes(24).toString('hex');
    const sessionUser: AuthenticatedSessionUser = {
      id: user.id,
      email: user.email,
      nombreCompleto: user.nombre_completo,
      roles,
      scope
    };

    if (this.sessionStore) {
      await this.sessionStore.clearAttempts(email);
      await this.sessionStore.saveSession(sid, {
        user: sessionUser,
        csrfToken,
        createdAt: Date.now(),
        lastActiveAt: Date.now()
      });
    } else if (this.redis.isConfigured) {
      await this.redis.del(attemptsKey, lockKey).catch(() => undefined);
      await this.redis.setJson(
        `sess:${sid}`,
        { user: sessionUser, csrfToken, createdAt: Date.now(), lastActiveAt: Date.now() },
        SESSION_IDLE_SECONDS
      );
      await this.redis.sadd(`user_sessions:${user.id}`, sid);
      await this.redis.expire(`user_sessions:${user.id}`, SESSION_MAX_AGE_SECONDS);
    }

    const resolvedTenantId = scope.tenantId ?? DEFAULT_TENANT_ID;
    const scopeMode: TenantScopeMode =
      roles.includes(UserRole.ADMIN) && scope.tenantTipo === 'INSTITUCION'
        ? 'GLOBAL'
        : scope.tenantTipo === 'FACULTAD'
          ? 'HIERARCHY'
          : 'TENANT';

    await this.runInTenant(
      {
        tenantId: resolvedTenantId,
        allowedTenantIds: scope.allowedTenantIds ?? [resolvedTenantId],
        scopeMode,
        bypass: false,
        subdomain: requestedSubdomain
      },
      async () => {
        await this.repo.updateLastLogin(user.id);
        await this.auditWriter.recordSecurityBestEffort({
          usuarioId: user.id,
          accion: 'LOGIN_SUCCESS',
          entidad: 'USUARIO',
          entidadId: user.id,
          detalles: { roles, tenantId: resolvedTenantId, tenantTipo: scope.tenantTipo },
          direccionIp: req.ip ?? null,
          agenteUsuario: typeof req.header === 'function' ? (req.header('user-agent') ?? null) : null,
          correlationId: req.id ? String(req.id) : null
        });
      }
    );

    setAuthCookies(res, sid, csrfToken, {
      secure: this.config.NODE_ENV === 'production',
      maxAgeSeconds: SESSION_MAX_AGE_SECONDS
    });

    const profile: UserProfileDto = {
      id: user.id,
      email: user.email,
      nombreCompleto: user.nombre_completo,
      dni: null,
      codigoUniversitario: user.codigo_universitario,
      roles,
      scope,
      estadoCuenta: user.estado_cuenta as UserAccountStatus,
      estaActivo: user.estado_cuenta === 'ACTIVO',
      version: user.version,
      ultimoAcceso: new Date().toISOString()
    };

    return { usuario: profile, csrfToken };
  }

  async logout(user: AuthenticatedSessionUser, req: Request & { id?: unknown }, res: Response): Promise<{ ok: true }> {
    if (user.sessionId) {
      if (this.sessionStore) {
        await this.sessionStore.deleteSession(user.sessionId, user.id);
      } else if (this.redis.isConfigured) {
        await this.redis.del(`sess:${user.sessionId}`).catch(() => undefined);
        await this.redis.srem(`user_sessions:${user.id}`, user.sessionId).catch(() => undefined);
      }
    }
    await this.auditWriter.recordSecurityBestEffort({
      usuarioId: user.id,
      accion: 'LOGOUT',
      entidad: 'USUARIO',
      entidadId: user.id,
      detalles: {},
      direccionIp: req.ip ?? null,
      agenteUsuario: req.header('user-agent') ?? null,
      correlationId: req.id ? String(req.id) : null
    });
    clearAuthCookies(res, this.config.NODE_ENV === 'production');
    return { ok: true };
  }

  async getMe(user: AuthenticatedSessionUser): Promise<UserProfileDto> {
    const row = await this.repo.findUserById(user.id);
    if (!row) {
      throw new UnauthorizedException({ code: 'USER_NOT_FOUND', message: 'Usuario no encontrado' });
    }
    const { roles, scope } = await this.repo.getUserRolesAndScope(user.id);
    return {
      id: row.id,
      email: row.email,
      nombreCompleto: row.nombre_completo,
      dni: null,
      codigoUniversitario: row.codigo_universitario,
      roles,
      scope,
      estadoCuenta: row.estado_cuenta as UserAccountStatus,
      estaActivo: row.estado_cuenta === 'ACTIVO',
      version: row.version,
      ultimoAcceso: row.ultimo_acceso ? row.ultimo_acceso.toISOString() : null
    };
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    if (this.sessionStore) {
      await this.sessionStore.revokeAllUserSessions(userId);
      return;
    }
    if (!this.redis.isConfigured) return;
    const sids = await this.redis.smembers(`user_sessions:${userId}`);
    if (sids.length > 0) {
      await this.redis.del(...sids.map((s) => `sess:${s}`));
    }
    await this.redis.del(`user_sessions:${userId}`);
  }

  /** Auto-registro automático (JIT) para DOCENTE y ESTUDIANTE con correo @unsch.edu.pe (P-03 aprobada). */
  async provisionJitAccount(
    dto: {
      email: string;
      nombreCompleto: string;
      rolSolicitado: UserRole.DOCENTE | UserRole.ESTUDIANTE;
      codigoUniversitario?: string;
      facultadId?: string;
    },
    meta: { ip?: string | null; userAgent?: string | null; correlationId?: string | null; subdomain?: string | null } = {}
  ): Promise<{ email: string; rol: UserRole; provisioned: boolean; verificationRequired: boolean }> {
    const email = normalizeEmailLower(dto.email);
    if (!email.endsWith('@unsch.edu.pe')) {
      throw new ForbiddenException({
        code: 'JIT_DOMAIN_NOT_ALLOWED',
        message: 'Solo se permite el auto-registro con correo institucional @unsch.edu.pe'
      });
    }

    const existing = await this.withLookup(() => this.repo.findUserByEmail(email));
    if (existing) {
      return { email, rol: dto.rolSolicitado, provisioned: false, verificationRequired: true };
    }

    const targetTenant =
      meta.subdomain && typeof this.repo.findTenantBySubdomain === 'function'
        ? await this.withLookup(() => this.repo.findTenantBySubdomain(meta.subdomain!))
        : undefined;
    const targetTenantId = targetTenant?.id ?? DEFAULT_TENANT_ID;

    const generatedSecret = randomBytes(32).toString('hex');
    const passwordHash = await hashPassword(generatedSecret);

    const runTx = async (trx: Parameters<KyselyIdentityRepository['createUser']>[0]) => {
      const created = await this.repo.createUser(trx, {
        ...(targetTenant ? { tenantId: targetTenantId } : {}),
        email,
        passwordHash,
        nombreCompleto: dto.nombreCompleto.trim(),
        dni: null,
        codigoUniversitario: dto.codigoUniversitario?.trim() ?? null,
        roles: [dto.rolSolicitado],
        ambitos: dto.facultadId ? [{ facultadId: dto.facultadId }] : [],
        asignadoPorId: null
      });

      await this.auditWriter.record(trx, {
        usuarioId: null,
        actorSistema: 'JIT_PROVISIONER',
        accion: 'JIT_PROVISION_USER',
        entidad: 'USUARIO',
        entidadId: created.id,
        detalles: { email, rol: dto.rolSolicitado, tenantId: targetTenantId },
        direccionIp: meta.ip ?? null,
        agenteUsuario: meta.userAgent ?? null,
        correlationId: meta.correlationId ?? null
      });
    };

    if (typeof this.dbService.withTenant === 'function') {
      await this.dbService.withTenant(targetTenantId, runTx);
    } else {
      await this.dbService.transaction(runTx);
    }

    return { email, rol: dto.rolSolicitado, provisioned: true, verificationRequired: true };
  }
}
