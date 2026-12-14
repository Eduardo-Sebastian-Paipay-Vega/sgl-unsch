/** Worker descartable del spike M0-05 (S-1, S-2, S-4, S-5). NO se despliega: corre en `wrangler dev --local`. */
import { Pool } from 'pg';
import { sql } from 'kysely';
import { pbkdf2, randomBytes, scrypt } from 'node:crypto';
import { createRequestContext, type RequestContext } from '@sgl-unsch/core-kernel';
import { KyselyAuditRepository, queryAuditLogs, type IntegrityDatabase } from '@sgl-unsch/integrity-core';
import { HyperdriveDbPort, kyselyOf } from '../../shared/db-hyperdrive';
import type { HyperdriveBinding, SqlPoolLike } from '../../shared/hyperdrive-db';

interface Env {
  HYPERDRIVE: HyperdriveBinding;
}

const T1 = '00000000-0000-4000-8000-000000000001';
const TA = '0000000a-0000-4000-8000-00000000000a';
const TB = '0000000b-0000-4000-8000-00000000000b';
const ctxOf = (tenantId: string): RequestContext => createRequestContext({ correlationId: 'spike', tenantId });

const poolOf = (env: Env, max: number): SqlPoolLike =>
  new Pool({ connectionString: env.HYPERDRIVE.connectionString, max, connectionTimeoutMillis: 5_000 }) as unknown as SqlPoolLike;

type SpikeDb = { 'sgl_spike.spike_rls': { id: number; tenant_id: string; v: string }; 'sgl_spike.spike_puestos': { id: number; reservado_por: string | null } };

async function s4(env: Env, max: number, n: number) {
  const shared = poolOf(env, max); // UN pool compartido: las transacciones reutilizan las mismas conexiones
  const port = new HyperdriveDbPort(() => shared);
  let leaks = 0;
  let wrongCount = 0;
  const job = async (i: number) => {
    const tenant = i % 2 === 0 ? TA : TB;
    await port.withTransaction(ctxOf(tenant), async (tx) => {
      const rows = await kyselyOf<SpikeDb>(tx).selectFrom('sgl_spike.spike_rls').select(['tenant_id', 'v']).execute();
      if (rows.length !== 5) wrongCount++;
      leaks += rows.filter((r) => r.tenant_id !== tenant).length;
    });
  };
  await Promise.all(Array.from({ length: n }, (_, i) => job(i)));
  await shared.end();
  return { max, transactions: n, leakedRows: leaks, wrongCount };
}

/** Control negativo: el patrón de NestJS con `set_config(…, false)` SÍ filtra el contexto a la siguiente petición. */
async function s4Control(env: Env) {
  const pool = poolOf(env, 1);
  const c1 = await pool.connect();
  await c1.query("SELECT set_config('app.tenant_id', $1, false)", [TA]);
  c1.release?.();
  const c2 = await pool.connect();
  const rows = await c2.query<{ tenant_id: string }>('SELECT tenant_id FROM sgl_spike.spike_rls');
  c2.release?.();
  await pool.end();
  return { leakedToNextCheckout: rows.rows.length > 0 && rows.rows.every((r) => r.tenant_id === TA) };
}

async function s5(env: Env, who: string) {
  const port = new HyperdriveDbPort(() => poolOf(env, 1), { ownsPool: true });
  return port.withTransaction(ctxOf(T1), async (tx) => {
    const db = kyselyOf<SpikeDb>(tx);
    const row = await db.selectFrom('sgl_spike.spike_puestos').select(['id', 'reservado_por']).where('id', '=', 1).forUpdate().executeTakeFirst();
    if (row?.reservado_por) return 'conflict';
    await sql`select pg_sleep(0.02)`.execute(db);
    await db.updateTable('sgl_spike.spike_puestos').set({ reservado_por: who }).where('id', '=', 1).execute();
    return 'ok';
  });
}

const scryptP = (pw: string, salt: string) => new Promise<Buffer>((res, rej) => scrypt(pw, salt, 64, (e, k) => (e ? rej(e) : res(k))));
const pbkdf2P = (pw: string, salt: string, it: number) => new Promise<Buffer>((res, rej) => pbkdf2(pw, salt, it, 64, 'sha256', (e, k) => (e ? rej(e) : res(k))));

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    try {
      switch (url.pathname) {
        case '/s1': {
          const deps = { db: HyperdriveDbPort.fromBinding(env.HYPERDRIVE), audit: new KyselyAuditRepository((tx) => kyselyOf<IntegrityDatabase>(tx)) };
          const q = (k: string) => url.searchParams.get(k) ?? undefined;
          const tenantId = q('tenant') ?? T1;
          const ctx = createRequestContext({ correlationId: 's1', tenantId, scopeMode: q('scope') === 'global' ? 'GLOBAL' : 'TENANT' });
          const out = await queryAuditLogs(deps, ctx, {
            usuarioId: q('usuarioId'),
            entidad: q('entidad'),
            accion: q('accion'),
            correlationId: q('correlationId'),
            fechaDesde: q('fechaDesde'),
            fechaHasta: q('fechaHasta'),
            page: url.searchParams.get('page'),
            pageSize: url.searchParams.get('pageSize')
          });
          return Response.json(out);
        }
        case '/s4':
          switch (url.searchParams.get('part')) {
            case 'a':
              return Response.json(await s4(env, 1, 100));
            case 'b':
              return Response.json(await s4(env, 5, 100));
            default:
              return Response.json(await s4Control(env));
          }
        case '/s5':
          return Response.json({ result: await s5(env, url.searchParams.get('who') ?? '?') });
        case '/s5/state': {
          const pool = poolOf(env, 1);
          const r = await pool.query<{ reservado_por: string | null }>('SELECT reservado_por FROM sgl_spike.spike_puestos WHERE id = 1');
          await pool.end();
          return Response.json(r.rows[0]);
        }
        case '/s2/scrypt': {
          const salt = randomBytes(16).toString('hex');
          const k = await scryptP('contraseña-de-prueba', salt);
          return Response.json({ len: k.length });
        }
        case '/s2/pbkdf2': {
          const k = await pbkdf2P('contraseña-de-prueba', 'sal', Number(url.searchParams.get('it') ?? '100000'));
          return Response.json({ len: k.length });
        }
        case '/s2/webcrypto': {
          const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('contraseña-de-prueba'), 'PBKDF2', false, ['deriveBits']);
          const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('sal'), iterations: Number(url.searchParams.get('it') ?? '100000') }, key, 512);
          return Response.json({ len: bits.byteLength });
        }
        case '/s7/echo':
          return new Response(request.body, { headers: { 'Content-Type': 'text/plain' } });
        case '/s7/echo2':
          return new Response(await request.arrayBuffer(), { headers: { 'Content-Type': 'text/plain' } });
        case '/s7/stream': {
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
        }
        case '/s2/base':
          return Response.json({ ok: true });
        default:
          return new Response('not found', { status: 404 });
      }
    } catch (err) {
      return Response.json({ error: err instanceof Error ? `${err.name}: ${err.message}` : String(err) }, { status: 500 });
    }
  }
};
