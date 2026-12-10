import { AsyncLocalStorage } from 'node:async_hooks';

export const DEFAULT_TENANT_ID = '00000000-0000-4000-8000-000000000001';

export type TenantScopeMode = 'TENANT' | 'HIERARCHY' | 'GLOBAL';

export interface TenantExecutionContext {
  tenantId: string;
  allowedTenantIds?: string[];
  scopeMode: TenantScopeMode;
  bypass?: boolean;
  subdomain?: string | null;
}

export const tenantContextStorage = new AsyncLocalStorage<TenantExecutionContext>();

export function getTenantContext(): TenantExecutionContext | undefined {
  return tenantContextStorage.getStore();
}

export function runWithTenantContext<T>(ctx: TenantExecutionContext, fn: () => T): T {
  return tenantContextStorage.run(ctx, fn);
}

const DNS_LABEL_PATTERN = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
const RESERVED_SUBDOMAINS = new Set(['www', 'api', 'edge', 'lab', 'labs', 'laboratorios', 'sgl', 'unsch']);
const IPV4_PATTERN = /^\d+\.\d+\.\d+\.\d+$/;

function sanitizeSubdomainLabel(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (!normalized || RESERVED_SUBDOMAINS.has(normalized)) return null;
  return DNS_LABEL_PATTERN.test(normalized) ? normalized : null;
}

/**
 * Extrae el subdominio de carrera/facultad desde `X-Tenant-Subdomain` o `Host` / `X-Forwarded-Host`.
 * Ejemplos soportados:
 *  - `sistemas.lab.unsch.edu.pe` -> `sistemas`
 *  - `sistemas.laboratorios.unsch.edu.pe` -> `sistemas`
 *  - `sistemas.lab.unsch` -> `sistemas`
 *  - `sistemas.localhost:3000` -> `sistemas`
 *  - `localhost:3000` / `lab.unsch.edu.pe` / `127.0.0.1` -> `null`
 */
export function extractTenantSubdomain(
  hostHeader?: string | null,
  explicitHeader?: string | null
): string | null {
  const fromExplicit = sanitizeSubdomainLabel(explicitHeader);
  if (fromExplicit) return fromExplicit;

  if (!hostHeader) return null;
  const hostWithoutPort = hostHeader.split(',')[0]!.trim().toLowerCase().replace(/^\[|\]$/g, '').split(':')[0] ?? '';
  if (!hostWithoutPort || hostWithoutPort === 'localhost' || IPV4_PATTERN.test(hostWithoutPort) || hostWithoutPort === '::1') {
    return null;
  }

  const labels = hostWithoutPort.split('.').filter(Boolean);
  // `<subdominio>.localhost`
  if (labels.length === 2 && labels[1] === 'localhost') {
    return sanitizeSubdomainLabel(labels[0]);
  }
  // `<subdominio>.lab.unsch` (3 etiquetas) o `<subdominio>.lab.unsch.edu.pe` (>= 4 etiquetas)
  if (labels.length >= 3) {
    if (labels.slice(1).join('.') === 'unsch.edu.pe' && RESERVED_SUBDOMAINS.has(labels[0]!)) {
      return null;
    }
    return sanitizeSubdomainLabel(labels[0]);
  }

  return null;
}
