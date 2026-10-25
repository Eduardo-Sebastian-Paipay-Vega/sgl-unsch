/**
 * Contratos y estructuras comunes de respuesta para la API de SGL-UNSCH
 */

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
}

export interface ApiErrorResponse {
  statusCode: number;
  timestamp: string;
  path: string;
  error: string;
  message: string | string[];
  correlationId?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PaginationQuery {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface IdempotencyEnvelope<T> {
  idempotencyKey: string;
  processedAt: string;
  payload: T;
}

export interface HealthCheckResult {
  status: 'ok' | 'error' | 'shutting_down';
  timestamp: string;
  uptimeSeconds: number;
  version: string;
  services: {
    database: 'up' | 'down';
    redis: 'up' | 'down';
    storage: 'up' | 'down';
  };
}

export interface InstitutionColorsConfig {
  primary: string;         // e.g. #00482B
  primaryDark: string;     // e.g. #00331E
  primaryLight: string;    // e.g. #0A5C39
  secondary: string;       // e.g. #002855
  secondaryDark: string;   // e.g. #001A3A
  secondaryLight: string;  // e.g. #0A3B75
  accent: string;          // e.g. #D4AF37
  statusOperational: string; // e.g. #2E7D32
  statusWarning: string;     // e.g. #ED6C02
  statusDanger: string;      // e.g. #D32F2F
  statusNeutral: string;     // e.g. #757575
}

export interface InstitutionBrandingConfig {
  code: string;
  name: string;
  acronym: string;
  systemName: string;
  slogan?: string;
  cityCountry: string;
  logoUrl: string;
  faviconUrl: string;
  contactEmail: string;
  footerText: string;
  colors: InstitutionColorsConfig;
}
