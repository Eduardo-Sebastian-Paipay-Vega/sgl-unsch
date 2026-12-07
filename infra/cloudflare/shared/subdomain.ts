const DNS_LABEL_PATTERN = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
const RESERVED_SUBDOMAINS = new Set(['www', 'api', 'edge', 'lab', 'labs', 'laboratorios', 'sgl', 'unsch']);
const IPV4_PATTERN = /^\d+\.\d+\.\d+\.\d+$/;

function sanitizeSubdomainLabel(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (!normalized || RESERVED_SUBDOMAINS.has(normalized)) return null;
  return DNS_LABEL_PATTERN.test(normalized) ? normalized : null;
}

/** Resuelve el subdominio de carrera/facultad desde `Host`, `X-Forwarded-Host` o `X-Tenant-Subdomain`. */
export function extractTenantSubdomain(
  hostHeader: string | null | undefined,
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
  if (labels.length === 2 && labels[1] === 'localhost') {
    return sanitizeSubdomainLabel(labels[0]);
  }
  if (labels.length >= 3) {
    if (labels.slice(1).join('.') === 'unsch.edu.pe' && RESERVED_SUBDOMAINS.has(labels[0]!)) {
      return null;
    }
    return sanitizeSubdomainLabel(labels[0]);
  }
  return null;
}
