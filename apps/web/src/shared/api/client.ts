import { ApiResponse, ApiErrorResponse } from '@sgl-unsch/contracts';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

export class ApiClientError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly errorDetails: ApiErrorResponse
  ) {
    super(
      Array.isArray(errorDetails.message)
        ? errorDetails.message.join(', ')
        : errorDetails.message || 'Error en la petición a la API'
    );
    this.name = 'ApiClientError';
  }
}

interface RequestOptions extends RequestInit {
  idempotencyKey?: string;
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');

  if (options.idempotencyKey) {
    headers.set('Idempotency-Key', options.idempotencyKey);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include'
  });

  if (!response.ok) {
    let errorJson: ApiErrorResponse;
    try {
      errorJson = await response.json();
    } catch {
      errorJson = {
        statusCode: response.status,
        timestamp: new Date().toISOString(),
        path: endpoint,
        error: response.statusText,
        message: 'No fue posible parsear la respuesta de error del servidor'
      };
    }
    throw new ApiClientError(response.status, errorJson);
  }

  return response.json();
}
