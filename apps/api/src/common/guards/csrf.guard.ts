import { timingSafeEqual } from 'node:crypto';
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { AuthenticatedSessionUser } from '../decorators/current-user.decorator';
import { IS_MACHINE_AUTH_KEY } from '../decorators/machine-auth.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request & { user?: AuthenticatedSessionUser }>();
    if (SAFE_METHODS.has(req.method.toUpperCase())) return true;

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

    const expected = req.user?.csrfToken;
    const provided = req.header('x-csrf-token');
    if (!expected || !provided) {
      throw new ForbiddenException({
        code: 'CSRF_TOKEN_INVALID',
        message: 'Cabecera X-CSRF-Token requerida o inválida (RN-SEG-21)'
      });
    }

    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(provided, 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new ForbiddenException({
        code: 'CSRF_TOKEN_INVALID',
        message: 'Token CSRF inválido'
      });
    }
    return true;
  }
}
