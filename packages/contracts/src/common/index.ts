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
  primary: string;         // e.g. #4F000B
  primaryDark: string;     // e.g. #3A0008
  primaryLight: string;    // e.g. #8F1025
  secondary: string;       // e.g. #3A0008
  secondaryDark: string;   // e.g. #290006
  secondaryLight: string;  // e.g. #7A1E30
  accent: string;          // e.g. #AF8846
  statusOperational: string; // e.g. #389F5A
  statusWarning: string;     // e.g. #E5B229
  statusDanger: string;      // e.g. #D04343
  statusNeutral: string;     // e.g. #707070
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
