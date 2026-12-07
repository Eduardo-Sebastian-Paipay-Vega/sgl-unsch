import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Optional, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole, type UserScope } from '@sgl-unsch/contracts';
import type { Request } from 'express';
import { AuditWriterService } from '../../modules/integrity/application/audit-writer.service';
import { IS_MACHINE_AUTH_KEY } from '../decorators/machine-auth.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { safeUrl } from '../http/safe-url';

export const ROLES_KEY = 'roles';

/**
 * Roles que habilitan la operación, copiados de la matriz rol × operación
 * (docs/requirements/matriz-rol-operacion.md, RN-SEG-24 de RF-002).
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

interface SessionUser {
  id?: string;
  roles: UserRole[];
  scope?: UserScope;
}

/**
 * Autorización por rol y ámbito (denegación por defecto para rutas no @Public ni @MachineAuth).
 */
@Injectable()
export class DynamicRbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Optional() private readonly auditWriter?: AuditWriterService
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (isPublic) return true;

    const isMachine = this.reflector.getAllAndOverride<boolean>(IS_MACHINE_AUTH_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (isMachine) return true;

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    const request = context.switchToHttp().getRequest<
      Request & {
        user?: SessionUser;
        params?: Record<string, string>;
        query?: Record<string, unknown>;
        body?: Record<string, unknown>;
      }
    >();
    const user = request.user;

    if (!requiredRoles || requiredRoles.length === 0) {
      this.logDenied(request, user?.id, 'ROLE_NOT_DECLARED');
      throw new ForbiddenException({
        code: 'ROLE_REQUIRED',
        message: 'La operación requiere declaración explícita de roles RBAC'
      });
    }

    if (!user || !Array.isArray(user.roles) || user.roles.length === 0) {
      this.logDenied(request, user?.id, 'ROLE_REQUIRED');
      throw new ForbiddenException({ code: 'ROLE_REQUIRED', message: 'La sesión no tiene un rol asignado' });
    }

    if (!requiredRoles.some((role) => user.roles.includes(role))) {
      this.logDenied(request, user.id, 'OPERATION_NOT_ALLOWED_FOR_ROLE');
      throw new ForbiddenException({
        code: 'OPERATION_NOT_ALLOWED_FOR_ROLE',
        message: 'Su rol no permite esta operación'
      });
    }

    if (user.roles.includes(UserRole.ADMIN)) return true;

    const targetLab =
      request.params?.laboratorioId ??
      request.params?.labId ??
      (typeof request.query?.laboratorioId === 'string' ? request.query.laboratorioId : undefined) ??
      (typeof request.query?.laboratorio_id === 'string' ? request.query.laboratorio_id : undefined) ??
      request.body?.laboratorioId ??
      request.body?.laboratorio_id;

    if (typeof targetLab === 'string' && !(user.scope?.laboratorioIds ?? []).includes(targetLab)) {
      this.logDenied(request, user.id, 'OUT_OF_SCOPE', targetLab);
      throw new ForbiddenException({
        code: 'OUT_OF_SCOPE',
        message: 'El laboratorio solicitado está fuera de su ámbito'
      });
    }

    const targetFac =
      request.params?.facultadId ??
      (typeof request.query?.facultadId === 'string' ? request.query.facultadId : undefined) ??
      request.body?.facultadId;

    if (
      typeof targetFac === 'string' &&
      user.roles.includes(UserRole.RESPONSABLE_FACULTAD) &&
      !(user.scope?.facultadIds ?? []).includes(targetFac)
    ) {
      this.logDenied(request, user.id, 'OUT_OF_SCOPE', targetFac);
      throw new ForbiddenException({
        code: 'OUT_OF_SCOPE',
        message: 'La facultad solicitada está fuera de su ámbito'
      });
    }

    return true;
  }

  private logDenied(
    req: Partial<Request> & { id?: unknown },
    userId: string | undefined,
    code: string,
    targetId?: string
  ): void {
    if (!this.auditWriter || !userId) return;
    void this.auditWriter.recordSecurityBestEffort({
      usuarioId: userId,
      accion: 'ACCESS_DENIED',
      entidad: 'RBAC',
      entidadId: targetId ?? null,
      detalles: { code, path: req.url ? safeUrl(req.url) : 'unknown', method: req.method ?? 'UNKNOWN' },
      direccionIp: req.ip ?? null,
      agenteUsuario: typeof req.header === 'function' ? (req.header('user-agent') ?? null) : null,
      correlationId: req.id ? String(req.id) : null
    });
  }
}
