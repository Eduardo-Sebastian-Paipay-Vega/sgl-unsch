import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole, type UserScope } from '@sgl-unsch/contracts';

export const ROLES_KEY = 'roles';

/**
 * Roles que habilitan la operación, copiados de la matriz rol × operación
 * (docs/requirements/matriz-rol-operacion.md, RN-SEG-24 de RF-002).
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

interface SessionUser {
  roles: UserRole[];
  scope?: UserScope;
}

/**
 * Autorización por rol y ámbito.
 *
 * 1. El rol habilita la operación: la sesión debe tener alguno de los roles de `@Roles`.
 *    No hay atajo para ADMIN: la matriz decide también para él (RN-ACT-64 le niega, por
 *    ejemplo, emitir el dictamen técnico de una baja).
 * 2. El ámbito la restringe: fuera de ADMIN, el laboratorio de la ruta o del cuerpo debe
 *    estar entre los asignados al usuario (RN-SEG-06, RN-SEG-07).
 *
 * Mientras no exista autenticación (F4, RF-001) una ruta sin `@Roles` se permite; al
 * activarla, el guard pasará a denegar por defecto (SDD M1/M5 §Seguridad).
 */
@Injectable()
export class DynamicRbacGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest<{
      user?: SessionUser;
      params?: Record<string, string>;
      body?: Record<string, unknown>;
    }>();
    const user = request.user;

    if (!user || !Array.isArray(user.roles) || user.roles.length === 0) {
      throw new ForbiddenException({ code: 'ROLE_REQUIRED', message: 'La sesión no tiene un rol asignado' });
    }

    if (!requiredRoles.some((role) => user.roles.includes(role))) {
      throw new ForbiddenException({
        code: 'OPERATION_NOT_ALLOWED_FOR_ROLE',
        message: 'Su rol no permite esta operación'
      });
    }

    if (user.roles.includes(UserRole.ADMIN)) return true;

    const targetLab = request.params?.laboratorioId ?? request.body?.laboratorioId;
    if (typeof targetLab === 'string' && !(user.scope?.laboratorioIds ?? []).includes(targetLab)) {
      throw new ForbiddenException({
        code: 'OUT_OF_SCOPE',
        message: 'El laboratorio solicitado está fuera de su ámbito'
      });
    }

    return true;
  }
}
