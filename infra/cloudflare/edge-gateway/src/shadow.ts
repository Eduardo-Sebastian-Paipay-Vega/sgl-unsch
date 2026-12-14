import { compareNormalized, VOLATILE_HEADERS, type CompareResult, type NormalizeOptions } from '../../shared/diff-normalizer';

export interface ShadowMetrics {
  emit(name: string, tags: Record<string, string>, value?: number): void;
}

export interface FetcherLike {
  fetch(req: Request): Promise<Response>;
}

export interface ShadowInput {
  key: string;
  request: Request;
  nestResponse: Response;
  worker: FetcherLike;
  timeoutMs?: number;
  maxBodyBytes?: number;
  normalize?: NormalizeOptions;
  metrics?: ShadowMetrics;
}

export interface ShadowResult {
  outcome: 'equal' | 'diff' | 'error' | 'timeout' | 'skipped';
  compare?: CompareResult;
  statusNest?: number;
  statusWorker?: number;
}

async function readJson(res: Response, max: number): Promise<{ ok: true; value: unknown } | { ok: false }> {
  const len = Number(res.headers.get('content-length') ?? '0');
  if (len > max) return { ok: false };
  const text = await res.text();
  if (text.length > max) return { ok: false };
  if (text === '') return { ok: true, value: null };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: true, value: text };
  }
}

/**
 * Réplica asíncrona de un GET idempotente (M1-06). NUNCA lanza ni afecta a la respuesta primaria: se ejecuta dentro de
 * `ctx.waitUntil` con tiempo máximo estricto. La respuesta del Worker jamás llega al usuario.
 */
export async function runShadow(input: ShadowInput): Promise<ShadowResult> {
  const timeoutMs = input.timeoutMs ?? 2_000;
  const max = input.maxBodyBytes ?? 1_000_000;
  const m = input.metrics;
  try {
    const headers = new Headers(input.request.headers);
    headers.set('X-Route-Mode', 'shadow');
    headers.set('X-Shadow', '1');
    const shadowReq = new Request(input.request.url, { method: input.request.method, headers });

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<'timeout'>((resolve) => {
      timer = setTimeout(() => resolve('timeout'), timeoutMs);
    });
    const workerRes = await Promise.race([input.worker.fetch(shadowReq), timeout]).finally(() => timer && clearTimeout(timer));
    if (workerRes === 'timeout') {
      m?.emit('paridad_shadow_error_total', { ruta: input.key, tipo: 'timeout' });
      return { outcome: 'timeout' };
    }

    const [n, w] = await Promise.all([readJson(input.nestResponse, max), readJson(workerRes, max)]);
    if (!n.ok || !w.ok) {
      m?.emit('paridad_shadow_skipped_total', { ruta: input.key });
      return { outcome: 'skipped' };
    }
    const compare = compareNormalized(
      { status: input.nestResponse.status, body: n.value, ct: input.nestResponse.headers.get('content-type')?.split(';')[0] },
      { status: workerRes.status, body: w.value, ct: workerRes.headers.get('content-type')?.split(';')[0] },
      input.normalize
    );
    // `VOLATILE_HEADERS` documenta qué cabeceras se ignoran: no se comparan cabeceras volátiles.
    void VOLATILE_HEADERS;
    if (compare.equal) {
      m?.emit('paridad_shadow_equal_total', { ruta: input.key });
      return { outcome: 'equal', compare, statusNest: input.nestResponse.status, statusWorker: workerRes.status };
    }
    m?.emit('paridad_diff_total', { ruta: input.key }, compare.diffs.length);
    return { outcome: 'diff', compare, statusNest: input.nestResponse.status, statusWorker: workerRes.status };
  } catch {
    m?.emit('paridad_shadow_error_total', { ruta: input.key, tipo: 'exception' });
    return { outcome: 'error' };
  }
}
