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
