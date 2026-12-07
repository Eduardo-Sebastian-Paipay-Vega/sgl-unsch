import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { UserRole, UserScope } from '@sgl-unsch/contracts';

export interface AuthenticatedSessionUser {
  id: string;
  email: string;
  nombreCompleto: string;
  roles: UserRole[];
  scope: UserScope;
  sessionId?: string;
  csrfToken?: string;
}

export interface RequestMetaContext {
  userId?: string;
  actorSistema?: string;
  ip?: string;
  userAgent?: string;
  correlationId?: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedSessionUser => {
    const req = ctx.switchToHttp().getRequest<{ user: AuthenticatedSessionUser }>();
    return req.user;
  }
);
