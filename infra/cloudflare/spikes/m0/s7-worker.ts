/** S-7(b): fidelidad HTTP de `createDomainWorker` en workerd (cabeceras, streams, errores). Descartable. */
import { DomainError } from '@sgl-unsch/core-kernel';
import { createDomainWorker } from '../../shared/domain-worker';

interface Env {
  DEFAULT_TENANT_ID: string;
  SESSION_DO: { idFromName(n: string): unknown; get(id: unknown): { fetch(r: Request): Promise<Response> } };
}

export default createDomainWorker<Env>({
  name: 's7',
  routes(app) {
    app.get('/headers', (c) => {
      const h = new Headers({ 'Content-Type': 'application/json', ETag: 'W/"7"', 'Cache-Control': 'no-store' });
      h.append('Set-Cookie', 'a=1; Path=/; HttpOnly');
      h.append('Set-Cookie', 'b=2; Path=/; Secure');
      h.append('X-Multi', 'x');
      h.append('X-Multi', 'y');
      return new Response(JSON.stringify({ ifMatch: c.req.header('if-match') ?? null, host: new URL(c.req.url).pathname }), { headers: h });
    });
    app.get('/stream', () => {
      const enc = new TextEncoder();
      const body = new ReadableStream({
        async start(ctrl) {
          for (let i = 1; i <= 5; i++) {
            ctrl.enqueue(enc.encode(`chunk-${i}\n`));
            await new Promise((r) => setTimeout(r, 40));
          }
          ctrl.close();
        }
      });
      return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    });
    app.post('/echo', async (c) => new Response(c.req.raw.body, { headers: { 'Content-Type': c.req.header('content-type') ?? 'application/octet-stream' } }));
    app.post('/echo2', async (c) => new Response(await c.req.arrayBuffer(), { headers: { 'Content-Type': c.req.header('content-type') ?? 'application/octet-stream' } }));
    app.get('/boom', () => {
      throw new Error('password=secreto-interno');
    });
    app.get('/domain', () => {
      throw new DomainError(404, 'AUDIT_LOG_NOT_FOUND', 'No existe');
    });
    app.get('/conflict', () => {
      throw new DomainError(412, 'VERSION_CONFLICT', 'versión');
    });
  }
});
