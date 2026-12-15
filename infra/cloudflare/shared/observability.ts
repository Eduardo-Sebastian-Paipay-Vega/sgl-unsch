/**
 * Observabilidad distribuida en Edge: `X-Correlation-Id`, Analytics Engine y alertas 5xx (IMP-20).
 */

export interface AnalyticsEngineDatasetLike {
  writeDataPoint(point: { indexes?: string[]; blobs?: string[]; doubles?: number[] }): void;
}

export interface ObservabilityEnv {
  DEFAULT_TENANT_ID?: string;
  ANALYTICS_ENGINE?: AnalyticsEngineDatasetLike;
  ON_5XX_ALERT?: (alert: Record<string, unknown>) => void | Promise<void>;
}

const SAFE_CORRELATION_RE = /^[a-zA-Z0-9._-]{1,128}$/;

export function resolveCorrelationId(request: Request): string {
  const incoming =
    request.headers.get('x-correlation-id')?.trim() ?? request.headers.get('x-request-id')?.trim();
  if (incoming && SAFE_CORRELATION_RE.test(incoming)) {
    return incoming;
  }
  return crypto.randomUUID();
}

export async function withEdgeObservability(
  serviceName: string,
  request: Request,
  env: ObservabilityEnv,
  handler: (tracedRequest: Request, correlationId: string) => Promise<Response>
): Promise<Response> {
  const start = Date.now();
  const correlationId = resolveCorrelationId(request);
  const url = new URL(request.url);
  const isWebSocketUpgrade = request.headers.get('Upgrade') === 'websocket';

  let tracedRequest = request;
  if (!isWebSocketUpgrade) {
    const headers = new Headers(request.headers);
    headers.set('X-Correlation-Id', correlationId);
    tracedRequest = new Request(request, { headers });
  }

  let response: Response;
  try {
    response = await handler(tracedRequest, correlationId);
  } catch (err) {
    const durationMs = Date.now() - start;
    const msg = err instanceof Error ? err.message : 'Error no controlado en Edge';
    response = new Response(JSON.stringify({ success: false, error: msg, correlationId }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Correlation-Id': correlationId }
    });
    recordMetrics(serviceName, request.method, url.pathname, 500, durationMs, correlationId, env);
    await env.ON_5XX_ALERT?.({
      service: serviceName,
      correlationId,
      method: request.method,
      path: url.pathname,
      status: 500,
      durationMs
    });
    return response;
  }

  const durationMs = Date.now() - start;
  const routeKey = response.headers.get('X-Internal-Route-Key') ?? `${request.method.toUpperCase()} ${url.pathname}`;
  const servedBy = response.headers.get('X-Served-By') ?? '';
  const routeMode = response.headers.get('X-Route-Mode') ?? '';
  const isFallback = response.headers.get('X-Internal-Fallback') === '1' ? 1 : 0;

  recordMetrics(serviceName, request.method, url.pathname, response.status, durationMs, correlationId, env, {
    routeKey,
    servedBy,
    routeMode,
    isFallback
  });

  if (response.status >= 500) {
    await env.ON_5XX_ALERT?.({
      service: serviceName,
      correlationId,
      method: request.method,
      path: url.pathname,
      routeKey,
      servedBy,
      routeMode,
      fallback: isFallback === 1,
      status: response.status,
      durationMs
    });
  }

  if (response.status === 101) {
    return response;
  }

  const outHeaders = new Headers(response.headers);
  outHeaders.delete('X-Internal-Route-Key');
  outHeaders.delete('X-Internal-Fallback');
  if (!outHeaders.has('X-Correlation-Id')) {
    outHeaders.set('X-Correlation-Id', correlationId);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: outHeaders
  });
}

function recordMetrics(
  serviceName: string,
  method: string,
  pathname: string,
  status: number,
  durationMs: number,
  correlationId: string,
  env: ObservabilityEnv,
  meta?: { routeKey?: string; servedBy?: string; routeMode?: string; isFallback?: number }
): void {
  try {
    env.ANALYTICS_ENGINE?.writeDataPoint({
      indexes: [env.DEFAULT_TENANT_ID ?? '00000000-0000-4000-8000-000000000001'],
      blobs: [
        serviceName,
        method,
        pathname,
        correlationId,
        meta?.routeKey ?? `${method.toUpperCase()} ${pathname}`,
        meta?.servedBy ?? '',
        meta?.routeMode ?? ''
      ],
      doubles: [
        status,
        durationMs,
        status >= 500 ? 1 : 0,
        meta?.isFallback ?? 0,
        status >= 400 && status < 500 ? 1 : 0
      ]
    });
  } catch {
    // Nunca interrumpir la petición si falla el envío de telemetría
  }
}
