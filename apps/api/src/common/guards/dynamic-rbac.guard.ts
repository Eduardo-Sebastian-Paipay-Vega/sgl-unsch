import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  SetMetadata
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@sgl-unsch/contracts';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class DynamicRbacGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()]
    );

    // Si la ruta no especifica roles explícitos, se permite el acceso (sujeto a autenticación)
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.roles) {
      throw new ForbiddenException(
        'Acceso denegado: Usuario no autenticado o sin roles asignados'
      );
    }

    // Administrador general de OTIC posee acceso irrestricto
    if (user.roles.includes(UserRole.ADMIN_GENERAL_OTIC)) {
      return true;
    }

    // Validación de rol requerido
    const hasRole = requiredRoles.some((role) => user.roles.includes(role));
    if (!hasRole) {
      throw new ForbiddenException(
        `Acceso denegado: Se requiere uno de los siguientes roles: ${requiredRoles.join(', ')}`
      );
    }

    // Validación de Ámbito Territorial (Scope) institucional
    const targetLabId = request.params?.laboratorioId || request.body?.laboratorioId;
    if (targetLabId && user.roles.includes(UserRole.RESPONSABLE_LABORATORIO)) {
      if (user.scope?.laboratorioId && user.scope.laboratorioId !== targetLabId) {
        throw new ForbiddenException(
          'Acceso denegado: El usuario no tiene jurisdicción sobre el laboratorio solicitado'
        );
      }
    }

    return true;
  }
}
