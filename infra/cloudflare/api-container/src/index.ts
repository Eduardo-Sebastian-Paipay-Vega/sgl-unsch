import { DurableObject } from 'cloudflare:workers';
import { INTERNAL_SESSION_HOST, resolveSessionBaseUrl } from './session-url';

/** Margen para el arranque en frío del contenedor (descarga de imagen + arranque de NestJS). */
const STARTUP_TIMEOUT_MS = 120_000;
/**
 * Tiempo sin peticiones antes de apagar el contenedor. Es mayor que el intervalo del Cron de
 * calentamiento (10 min) para que, en horario académico, la API no vuelva a arrancar en frío.
 */
const INACTIVITY_TIMEOUT_MS = 15 * 60_000;
/** Imagen con la que se arrancó el contenedor en marcha (para detectar despliegues nuevos). */
const IMAGE_STORAGE_KEY = 'container-image';

interface Env {
  API_CONTAINER: DurableObjectNamespace<ApiContainer>;
  DATABASE_URL: string;
  REDIS_URL?: string;
  JWT_SECRET: string;
  CORS_ORIGIN: string;
  SESSION_DO_BASE_URL?: string;
  EDGE_INTERNAL_SECRET?: string;
  METRICS_TOKEN?: string;
  R2_PUBLIC_EDGE_URL?: string;
  R2_SIGNING_SECRET?: string;
  QUEUE_INGEST_URL?: string;
  NOTIFICATIONS_INGEST_URL?: string;
  PASSWORD_RESET_BASE_URL?: string;
  TURNSTILE_SECRET?: string;
  TURNSTILE_HOSTNAMES?: string;
  /**
   * T-03: Service Binding al Edge Gateway (lo añade `scripts/deploy-cloudflare.mjs` cuando el Gateway ya
   * existe). Con él, las llamadas de sesión no salen a internet.
   */
  EDGE_GATEWAY?: Fetcher;
}

export class ApiContainer extends DurableObject<Env> {
  private starting?: Promise<void>;
  /** Último motivo de salida del contenedor (T-01: el stdout no es legible, pero `monitor()` informa de la salida). */
  private lastExit?: string;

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
    // Un despliegue publica una imagen nueva, pero el contenedor en marcha (mantenido vivo por el Cron
    // de calentamiento) seguiría sirviendo la anterior: si cambió, se reinicia una vez con la nueva.
    const image = container.images.base;
    if (container.running && (await this.ctx.storage.get<string>(IMAGE_STORAGE_KEY)) !== image) {
      await container.destroy('Imagen nueva desplegada').catch(() => undefined);
    }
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
        'METRICS_TOKEN',
        'R2_PUBLIC_EDGE_URL',
        'R2_SIGNING_SECRET',
        'QUEUE_INGEST_URL',
        'NOTIFICATIONS_INGEST_URL',
        'PASSWORD_RESET_BASE_URL',
        'TURNSTILE_SECRET',
        'TURNSTILE_HOSTNAMES'
      ] as const) {
        const value = this.env[key];
        if (value) env[key] = value;
      }
      const sessionUrl = resolveSessionBaseUrl(this.env.SESSION_DO_BASE_URL, Boolean(this.env.EDGE_GATEWAY));
      if (sessionUrl) env.SESSION_DO_BASE_URL = sessionUrl;
      container.start({ image, instance: 'basic', enableInternet: true, env });
      if (this.env.EDGE_GATEWAY && this.env.SESSION_DO_BASE_URL) {
        // T-03: el tráfico HTTP del Container hacia el host interno de sesión va al Gateway por Service Binding.
        await container.interceptOutboundHttp(`${INTERNAL_SESSION_HOST}:80`, this.env.EDGE_GATEWAY);
      }
      this.lastExit = undefined;
      // Diagnóstico de arranque (T-01): registra la salida del proceso en Workers Logs (observability).
      void container.monitor().then(
        () => this.recordExit('el proceso terminó con código 0'),
        (error: unknown) => this.recordExit(error instanceof Error ? error.message : String(error))
      );
      await this.ctx.storage.put(IMAGE_STORAGE_KEY, image);
    }
    await container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS);
    const port = container.getTcpPort(3001);
    // El primer arranque descarga la imagen y levanta NestJS con 1/4 de vCPU (`basic`):
    // puede superar ampliamente los 20 s, así que se espera por tiempo y no por intentos.
    const startedAt = Date.now();
    const deadline = startedAt + STARTUP_TIMEOUT_MS;
    while (Date.now() < deadline) {
      // Margen de 5 s: justo tras start() el estado `running` puede no reflejarse aún.
      if (Date.now() - startedAt > 5_000 && !container.running) {
        throw new Error(`API container exited during startup${this.lastExit ? ` (${this.lastExit})` : ''}`);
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

  private recordExit(reason: string): void {
    this.lastExit = reason;
    console.error(`[api-container] salida del contenedor: ${reason}`);
  }
}

const API_INSTANCE = 'sgl-api-staging';

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return env.API_CONTAINER.getByName(API_INSTANCE).fetch(request);
  },

  /**
   * Calentamiento en horario académico (Cron Triggers de wrangler.jsonc, lun-sáb 07:00-21:59 hora de
   * Lima = 12:00-02:59 UTC): pide `/health/live`, que no consulta la base, para mantener vivo el
   * contenedor sin despertar ni consumir horas de Neon.
   */
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      env.API_CONTAINER.getByName(API_INSTANCE)
        .fetch(new Request('https://api-container/health/live'))
        .then((res) => res.body?.cancel())
    );
  }
};
