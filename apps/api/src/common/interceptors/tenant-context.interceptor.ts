import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { UserRole } from '@sgl-unsch/contracts';
import type { Request } from 'express';
import type { AuthenticatedSessionUser } from '../decorators/current-user.decorator';
import {
  DEFAULT_TENANT_ID,
  extractTenantSubdomain,
  tenantContextStorage,
  type TenantExecutionContext,
  type TenantScopeMode
} from '../../infrastructure/database/tenant-context';

export interface RequestWithTenant extends Request {
  user?: AuthenticatedSessionUser;
  machineScope?: { laboratorioId: string; tokenId: string; tenantId?: string };
  tenantSubdomain?: string | null;
}

export function resolveRequestTenantContext(req: RequestWithTenant): TenantExecutionContext {
  const subdomain = extractTenantSubdomain(
    req.header('x-forwarded-host') ?? req.header('host'),
    req.header('x-tenant-subdomain')
  );
  req.tenantSubdomain = subdomain;

  if (req.user) {
    const scope = req.user.scope ?? {};
    const tenantId = scope.tenantId || DEFAULT_TENANT_ID;
    const isAdmin = Array.isArray(req.user.roles) && req.user.roles.includes(UserRole.ADMIN);
    const tenantTipo = scope.tenantTipo ?? (tenantId === DEFAULT_TENANT_ID ? 'INSTITUCION' : 'CARRERA');

    let scopeMode: TenantScopeMode = 'TENANT';
    if (isAdmin && tenantTipo === 'INSTITUCION') {
      scopeMode = 'GLOBAL';
    } else if (tenantTipo === 'FACULTAD') {
      scopeMode = 'HIERARCHY';
    }

    const allowedTenantIds =
      scope.allowedTenantIds && scope.allowedTenantIds.length > 0 ? scope.allowedTenantIds : [tenantId];

    return {
      tenantId,
      allowedTenantIds,
      scopeMode,
      bypass: false,
      subdomain
    };
  }

  if (req.machineScope?.tenantId) {
    return {
      tenantId: req.machineScope.tenantId,
      allowedTenantIds: [req.machineScope.tenantId],
      scopeMode: 'TENANT',
      bypass: false,
      subdomain
    };
  }

  return {
    tenantId: DEFAULT_TENANT_ID,
    allowedTenantIds: [DEFAULT_TENANT_ID],
    scopeMode: 'TENANT',
    bypass: false,
    subdomain
  };
}

/**
 * Propaga el contexto multi-tenant (UNSCH Global -> Facultad -> Carrera) y el subdominio
 * activo dentro de `AsyncLocalStorage` durante todo el ciclo de vida del endpoint NestJS.
 */
@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }
    const req = context.switchToHttp().getRequest<RequestWithTenant>();
    const ctx = resolveRequestTenantContext(req);

    return new Observable((subscriber) => {
      let innerSubscription: { unsubscribe(): void } | undefined;
      tenantContextStorage.run(ctx, () => {
        innerSubscription = next.handle().subscribe({
          next: (val) => subscriber.next(val),
          error: (err) => subscriber.error(err),
          complete: () => subscriber.complete()
        });
      });
      return () => innerSubscription?.unsubscribe();
    });
  }
}
