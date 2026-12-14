import type { UserRole } from '@sgl-unsch/contracts';

export type AuthMode = 'session' | 'machine' | 'edge-internal' | 'anonymous';
export type TenantScopeMode = 'TENANT' | 'HIERARCHY' | 'GLOBAL';

/** Contexto de petición tipado que reciben los casos de uso (sin dependencia de HTTP). */
export interface RequestContext {
  readonly correlationId: string;
  readonly tenantId: string;
  readonly userId: string | null;
  /** Rol efectivo principal (catálogo cerrado de 6 roles); `null` si es anónimo/máquina. */
  readonly role: UserRole | null;
  readonly roles: readonly UserRole[];
  readonly labIds: readonly string[];
  readonly facultadIds: readonly string[];
  readonly allowedTenantIds: readonly string[];
  readonly scopeMode: TenantScopeMode;
  readonly bypass: boolean;
  readonly authMode: AuthMode;
}

export interface RequestContextInput {
  correlationId: string;
  tenantId: string;
  userId?: string | null;
  roles?: readonly UserRole[];
  labIds?: readonly string[];
  facultadIds?: readonly string[];
  allowedTenantIds?: readonly string[];
  scopeMode?: TenantScopeMode;
  bypass?: boolean;
  authMode?: AuthMode;
}

/** Construye un contexto con los mismos valores por defecto que NestJS (`TENANT`, sin bypass). */
export function createRequestContext(input: RequestContextInput): RequestContext {
  const roles = input.roles ?? [];
  return Object.freeze({
    correlationId: input.correlationId,
    tenantId: input.tenantId,
    userId: input.userId ?? null,
    role: roles[0] ?? null,
    roles,
    labIds: input.labIds ?? [],
    facultadIds: input.facultadIds ?? [],
    allowedTenantIds: input.allowedTenantIds && input.allowedTenantIds.length > 0 ? input.allowedTenantIds : [input.tenantId],
    scopeMode: input.scopeMode ?? 'TENANT',
    bypass: input.bypass ?? false,
    authMode: input.authMode ?? (input.userId ? 'session' : 'anonymous')
  });
}

export type TenantKind = 'INSTITUCION' | 'FACULTAD' | 'CARRERA';

export interface TenantScopeInput {
  roles: readonly string[];
  tenantId?: string | null;
  tenantTipo?: TenantKind | null;
  allowedTenantIds?: readonly string[] | null;
}

/**
 * Misma regla que `resolveRequestTenantContext` de apps/api (`tenant-context.interceptor.ts`):
 * ADMIN de una INSTITUCION ⇒ GLOBAL; tenant FACULTAD ⇒ HIERARCHY; resto ⇒ TENANT.
 */
export function deriveTenantScope(input: TenantScopeInput, defaultTenantId: string) {
  const tenantId = input.tenantId || defaultTenantId;
  const isAdmin = input.roles.includes('ADMIN');
  const tenantTipo: TenantKind = input.tenantTipo ?? (tenantId === defaultTenantId ? 'INSTITUCION' : 'CARRERA');
  let scopeMode: TenantScopeMode = 'TENANT';
  if (isAdmin && tenantTipo === 'INSTITUCION') scopeMode = 'GLOBAL';
  else if (tenantTipo === 'FACULTAD') scopeMode = 'HIERARCHY';
  const allowedTenantIds = input.allowedTenantIds && input.allowedTenantIds.length > 0 ? [...input.allowedTenantIds] : [tenantId];
  return { tenantId, allowedTenantIds, scopeMode } as const;
}
