import { DurableObject } from 'cloudflare:workers';

/** Margen para el arranque en frío del contenedor (descarga de imagen + arranque de NestJS). */
const STARTUP_TIMEOUT_MS = 120_000;

interface Env {
  API_CONTAINER: DurableObjectNamespace<ApiContainer>;
  DATABASE_URL: string;
  REDIS_URL?: string;
  JWT_SECRET: string;
  CORS_ORIGIN: string;
  SESSION_DO_BASE_URL?: string;
  EDGE_INTERNAL_SECRET?: string;
  R2_PUBLIC_EDGE_URL?: string;
  R2_SIGNING_SECRET?: string;
  QUEUE_INGEST_URL?: string;
  TURNSTILE_SECRET?: string;
  TURNSTILE_HOSTNAMES?: string;
}

export class ApiContainer extends DurableObject<Env> {
  private starting?: Promise<void>;

  async fetch(request: Request): Promise<Response> {
    this.starting ??= this.startContainer().finally(() => {
      this.starting = undefined;
    });
    await this.starting;
    const url = new URL(request.url);
    url.protocol = 'http:';
    url.host = 'container';
    const forwarded = new Request(url, request);
    forwarded.headers.delete('host');
    return this.ctx.container!.getTcpPort(3001).fetch(forwarded);
  }

  private async startContainer(): Promise<void> {
    const container = this.ctx.container;
    if (!container) throw new Error('API container binding unavailable');
    if (!container.running) {
      const { DATABASE_URL, REDIS_URL, JWT_SECRET, CORS_ORIGIN } = this.env;
      if (!DATABASE_URL || !JWT_SECRET || !CORS_ORIGIN) {
        throw new Error('API container configuration incomplete');
      }
      const env: Record<string, string> = {
        NODE_ENV: 'production',
        PORT: '3001',
        DATABASE_URL,
        JWT_SECRET,
        CORS_ORIGIN
      };
      if (REDIS_URL) env.REDIS_URL = REDIS_URL;
      for (const key of [
        'SESSION_DO_BASE_URL',
        'EDGE_INTERNAL_SECRET',
        'R2_PUBLIC_EDGE_URL',
        'R2_SIGNING_SECRET',
        'QUEUE_INGEST_URL',
        'TURNSTILE_SECRET',
        'TURNSTILE_HOSTNAMES'
      ] as const) {
        const value = this.env[key];
        if (value) env[key] = value;
      }
      container.start({ image: container.images.base, instance: 'basic', enableInternet: true, env });
    }
    await container.setInactivityTimeout(120_000);
    const port = container.getTcpPort(3001);
    // El primer arranque descarga la imagen y levanta NestJS con 1/4 de vCPU (`basic`):
    // puede superar ampliamente los 20 s, así que se espera por tiempo y no por intentos.
    const startedAt = Date.now();
    const deadline = startedAt + STARTUP_TIMEOUT_MS;
    while (Date.now() < deadline) {
      // Margen de 5 s: justo tras start() el estado `running` puede no reflejarse aún.
      if (Date.now() - startedAt > 5_000 && !container.running) {
        throw new Error('API container exited during startup');
      }
      try {
        const response = await port.fetch('http://container/health/live', { signal: AbortSignal.timeout(1000) });
        await response.body?.cancel();
        if (response.ok) return;
      } catch {
        /* el proceso todavía está arrancando */
      }
      await scheduler.wait(500);
    }
    throw new Error('API container startup timed out');
  }
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return env.API_CONTAINER.getByName('sgl-api-staging').fetch(request);
  }
};
