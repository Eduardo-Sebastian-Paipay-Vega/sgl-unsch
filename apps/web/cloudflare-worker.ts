// Generado por el build de OpenNext: puede existir o no al comprobar tipos (ts-expect-error daba TS2578 si .open-next ya existía).
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import handler from './.open-next/worker.js';

interface Env {
  API_GATEWAY: { fetch(request: Request): Promise<Response> };
}

export default {
  fetch(request: Request, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void; passThroughOnException(): void }): Promise<Response> {
    const url = new URL(request.url);
    // Toda visita por http se redirige a https (el certificado del borde ya cubre el dominio).
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
      return Promise.resolve(Response.redirect(url.toString(), 301));
    }
    const path = url.pathname;
    if (path.startsWith('/api/v1/') || path.startsWith('/ws/v1/') || path.startsWith('/health/')) {
      return env.API_GATEWAY.fetch(request);
    }
    return handler.fetch(request, env, ctx);
  }
};
