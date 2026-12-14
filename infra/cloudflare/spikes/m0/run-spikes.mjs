#!/usr/bin/env node
/**
 * Orquestador del spike M0-05 (S-1…S-7) en `wrangler dev --local` (workerd real) con Hyperdrive LOCAL.
 * No despliega nada. Escribe datos crudos en docs/architecture/cloud-evolution/evidencias/M0-05/raw/.
 *   node infra/cloudflare/spikes/m0/run-spikes.mjs [s1 s2 s3 s4 s5 s7 ...]
 * Requiere: PostgreSQL local (DATABASE_URL del .env) y `node scripts/cloud/entorno-paridad.mjs` ejecutado antes.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
process.loadEnvFile(path.join(root, '.env'));
const rawDir = path.join(root, 'docs', 'architecture', 'cloud-evolution', 'evidencias', 'M0-05', 'raw');
fs.mkdirSync(rawDir, { recursive: true });
const wranglerJs = path.join(fs.realpathSync(path.join(root, 'node_modules', 'wrangler')), 'bin', 'wrangler.js');
const T1 = '00000000-0000-4000-8000-000000000001';

const want = new Set(process.argv.slice(2).length ? process.argv.slice(2) : ['s1', 's2', 's3', 's4', 's5', 's7']);
const save = (name, data) => fs.writeFileSync(path.join(rawDir, `${name}.json`), JSON.stringify(data, null, 2));
const pct = (arr, p) => {
  const s = [...arr].sort((a, b) => a - b);
  return +s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))].toFixed(2);
};
const stats = (arr) => ({ n: arr.length, p50: pct(arr, 50), p95: pct(arr, 95), p99: pct(arr, 99), max: +Math.max(...arr).toFixed(2), mean: +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const env = { versions: { node: process.version, wrangler: JSON.parse(fs.readFileSync(path.join(path.dirname(path.dirname(wranglerJs)), 'package.json'), 'utf8')).version }, os: `${os.platform()} ${os.release()}`, cpus: os.cpus().length, fidelity: 'local' };

async function startWorker(config, port, readyPath = '/s2/base') {
  const child = spawn(process.execPath, [wranglerJs, 'dev', '--local', '-c', config, '--port', String(port), '--persist-to', path.join(os.tmpdir(), `spike-persist-${port}`)], {
    cwd: here,
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: process.env.DATABASE_URL, CI: '1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  child.stderr.on('data', (d) => (log += d));
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 90; i++) {
    await sleep(500);
    try {
      await fetch(`${base}${readyPath}`);
      return { base, log: () => log, stop: () => child.kill() };
    } catch {
      /* aún arrancando */
    }
    if (child.exitCode !== null) throw new Error(`wrangler terminó (${child.exitCode}): ${log.slice(-600)}`);
  }
  child.kill();
  throw new Error(`wrangler no arrancó: ${log.slice(-600)}`);
}

const timed = async (url, init) => {
  const t = performance.now();
  const res = await fetch(url, init);
  const body = await res.text();
  return { ms: performance.now() - t, status: res.status, body };
};

const results = {};

// ── S-3: tamaño del bundle del Worker integrity completo (Hono + Kysely + pg + núcleos) ───────────────────────
if (want.has('s3')) {
  const out = path.join(os.tmpdir(), `spike-s3-${Date.now()}`);
  const r = spawnSync(process.execPath, [wranglerJs, 'deploy', '--dry-run', '--outdir', out, '-c', 'wrangler.s3.jsonc'], { cwd: here, encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
  const m = (r.stdout + r.stderr).match(/Total Upload: ([\d.]+) KiB \/ gzip: ([\d.]+) KiB/);
  const js = path.join(out, 'index.js');
  const size = fs.statSync(js).size;
  const gz = zlib.gzipSync(fs.readFileSync(js), { level: 9 }).length;
  results.s3 = { totalUploadKiB: m ? +m[1] : null, gzipKiB: m ? +m[2] : null, indexJsBytes: size, indexJsGzipBytes: gz, limitUncompressedMiB: 64, usedPercentOfLimit: +((size / (64 * 1024 * 1024)) * 100).toFixed(2), docsLimitsRead: '2026-12-13 developers.cloudflare.com/workers/platform/limits (64 MiB sin comprimir; sin límite comprimido; arranque ≤ 1 s; CPU 10 ms Free / 5 min Paid, 30 s por defecto; memoria 128 MB)' };
  console.log('S-3', results.s3);
}

// ── Workers que usan Hyperdrive local ─────────────────────────────────────────────────────────────────────────
let spike;
if (['s1', 's2', 's4', 's5', 's7'].some((k) => want.has(k))) spike = await startWorker('wrangler.spike.jsonc', 8791);

try {
  // ── S-1: caso de uso real con Kysely + pg + Hyperdrive (comparado contra SQL independiente) ─────────────────
  if (want.has('s1')) {
    const direct = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await direct.connect();
    await direct.query('BEGIN READ ONLY');
    await direct.query("SELECT set_config('app.tenant_id', $1, true), set_config('app.allowed_tenant_ids', $1, true), set_config('app.tenant_scope_mode','TENANT',true), set_config('app.tenant_bypass','0',true)", [T1]);
    const total = Number((await direct.query('SELECT count(*) AS n FROM auditoria_eventos')).rows[0].n);
    const ids = (await direct.query('SELECT id FROM auditoria_eventos ORDER BY fecha_evento DESC LIMIT 20')).rows.map((r) => r.id);
    await direct.query('COMMIT');
    await direct.end();
    const first = await timed(`${spike.base}/s1?pageSize=20`);
    const body = JSON.parse(first.body);
    const lat = [];
    let failures = 0;
    for (let i = 0; i < 200; i++) {
      const r = await timed(`${spike.base}/s1?pageSize=20`);
      if (r.status !== 200) failures++;
      lat.push(r.ms);
    }
    results.s1 = {
      baselineSql: { total, firstIds: ids.length },
      workerTotal: body.total,
      sameTotal: body.total === total,
      sameIdsAndOrder: JSON.stringify(body.items?.map((i) => i.id)) === JSON.stringify(ids),
      shape: Object.keys(body).sort(),
      requests: 200,
      failures,
      hungErrors: failures,
      latencyMs: stats(lat),
      fidelity: 'local: PostgreSQL en localhost, Hyperdrive emulado por Miniflare; la latencia NO es representativa de Neon/Hyperdrive reales'
    };
    // Diferencial contra NestJS REAL (opcional): NEST_URL + ADMIN_EMAIL + ADMIN_PASSWORD (semilla local).
    if (process.env.NEST_URL && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      const login = await fetch(`${process.env.NEST_URL}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }) });
      const cookie = login.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
      const diffs = [];
      for (const q of ['pageSize=20', 'page=2&pageSize=10', 'pageSize=5&entidad=activos', 'pageSize=100']) {
        const nest = await (await fetch(`${process.env.NEST_URL}/api/v1/integrity/audit-logs?${q}`, { headers: { cookie } })).json();
        const worker = await (await fetch(`${spike.base}/s1?${q}&scope=global`)).json();
        diffs.push({ query: q, equal: JSON.stringify(nest.data) === JSON.stringify(worker), nestTotal: nest.data?.total, workerTotal: worker.total });
      }
      results.s1.diferencialNestJS = diffs;
    }
    console.log('S-1', JSON.stringify(results.s1.diferencialNestJS ?? 'sin diferencial NestJS'));
  }

  // ── S-2: scrypt / PBKDF2 en workerd (tiempo de pared por petición; workerd congela el reloj durante la CPU) ──
  if (want.has('s2')) {
    const run = async (path, n) => {
      const lat = [];
      let ok = 0;
      let lastErr = null;
      for (let i = 0; i < n; i++) {
        const r = await timed(`${spike.base}${path}`);
        if (r.status === 200) ok++;
        else lastErr = r.body.slice(0, 200);
        lat.push(r.ms);
      }
      return { path, ok, n, lastErr, latencyMs: stats(lat) };
    };
    await run('/s2/base', 5);
    results.s2 = { base: await run('/s2/base', 30), scrypt: await run('/s2/scrypt', 30), pbkdf2_100k_node: await run('/s2/pbkdf2?it=100000', 30), pbkdf2_100k_webcrypto: await run('/s2/webcrypto?it=100000', 30), pbkdf2_600k_webcrypto: await run('/s2/webcrypto?it=600000', 10) };
    const c = await Promise.all(Array.from({ length: 10 }, () => timed(`${spike.base}/s2/scrypt`)));
    results.s2.scrypt_10_concurrentes = { statuses: c.map((x) => x.status), totalMsMax: +Math.max(...c.map((x) => x.ms)).toFixed(1) };
    results.s2.note = 'Tiempo de pared (incluye ~1–3 ms de ida y vuelta local). El límite real de CPU solo se aplica en la plataforma; aquí NO se aplica. Referencia de límites: Free 10 ms / Paid 5 min (30 s por defecto).';
    console.log('S-2', JSON.stringify(results.s2, null, 1).slice(0, 900));
  }

  // ── S-4: aislamiento RLS con set_config(…, true) — 100 transacciones intercaladas de dos tenants ───────────
  if (want.has('s4')) {
    const part = async (q) => {
      const r = await timed(`${spike.base}/s4?part=${q}`);
      return { status: r.status, ...JSON.parse(r.body) };
    };
    results.s4 = { max1_100tx: await part('a'), max5_100tx: await part('b'), controlNegativo: await part('control') };
    results.s4.fidelity = 'local: conexión directa a PostgreSQL local; el modo transacción de Hyperdrive (reasignación de conexiones) solo se puede confirmar en plataforma';
    console.log('S-4', results.s4);
  }

  // ── S-5: 50 reservas simultáneas al mismo puesto (SELECT … FOR UPDATE) ──────────────────────────────────────
  if (want.has('s5')) {
    const reset = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await reset.connect();
    await reset.query('UPDATE sgl_spike.spike_puestos SET reservado_por = NULL WHERE id = 1');
    await reset.end();
    const t0 = performance.now();
    const res = await Promise.all(Array.from({ length: 50 }, (_, i) => timed(`${spike.base}/s5?who=u${i}`)));
    const elapsed = performance.now() - t0;
    const outcomes = res.map((r) => (r.status === 200 ? JSON.parse(r.body).result : `HTTP${r.status}:${r.body.slice(0, 80)}`));
    const state = JSON.parse((await timed(`${spike.base}/s5/state`)).body);
    results.s5 = { concurrent: 50, ok: outcomes.filter((o) => o === 'ok').length, conflict: outcomes.filter((o) => o === 'conflict').length, other: outcomes.filter((o) => o !== 'ok' && o !== 'conflict'), winner: state.reservado_por, totalMs: +elapsed.toFixed(0), latencyMs: stats(res.map((r) => r.ms)), fidelity: 'local (sin pinning real de Hyperdrive)' };
    console.log('S-5', results.s5);
  }
} finally {
  if (!want.has('s7')) spike?.stop(); // con S-7 el Worker de control se detiene más abajo
}

const control = {};
if (want.has('s7') && spike) {
  const lens = [];
  try {
    const sres = await fetch(`${spike.base}/s7/stream`);
    const rd = sres.body.getReader();
    const t = performance.now();
    for (;;) {
      const { done } = await rd.read();
      if (done) break;
      lens.push(+(performance.now() - t).toFixed(0));
    }
    control.plainStream = { chunksSeen: lens.length, spanMs: lens.at(-1) - lens[0] };
  } catch (err) {
    control.plainStream = { error: String(err.cause?.code ?? err.message) };
  }
  const big = 'x'.repeat(256_000);
  try {
    const e2 = await fetch(`${spike.base}/s7/echo2`, { method: 'POST', body: big, headers: { 'content-type': 'text/plain' } });
    control.plainEcho256KB_buffered = { status: e2.status, equal: e2.status === 200 && (await e2.text()) === big };
  } catch (err) {
    control.plainEcho256KB_buffered = { error: String(err.cause?.code ?? err.message) };
  }
  try {
    const e = await fetch(`${spike.base}/s7/echo`, { method: 'POST', body: big, headers: { 'content-type': 'text/plain' } });
    control.plainEcho256KB_passthrough = { status: e.status, equal: e.status === 200 && (await e.text()) === big };
  } catch (err) {
    control.plainEcho256KB_passthrough = { error: String(err.cause?.code ?? err.message) };
  }
  console.log('S-7 control (Worker sin Hono)', control);
}
spike?.stop();

// ── S-7(b): fidelidad HTTP de createDomainWorker en workerd ────────────────────────────────────────────────────
if (want.has('s7')) {
  const w7 = await startWorker('wrangler.s7.jsonc', 8792, '/headers');
  try {
    const out = {};
    const h = await fetch(`${w7.base}/headers`, { headers: { 'If-Match': '"7"', 'X-Correlation-Id': 'abc-1' } });
    out.headers = { setCookie: h.headers.getSetCookie(), xMulti: h.headers.get('x-multi'), etag: h.headers.get('etag'), correlation: h.headers.get('x-correlation-id'), servedBy: h.headers.get('x-served-by'), routeMode: h.headers.get('x-route-mode'), csp: !!h.headers.get('content-security-policy'), body: await h.json() };
    const t = performance.now();
    const s = await fetch(`${w7.base}/stream`);
    const reader = s.body.getReader();
    const marks = [];
    let text = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      marks.push(+(performance.now() - t).toFixed(0));
      text += new TextDecoder().decode(value);
    }
    out.stream = { chunksSeen: marks.length, firstChunkMs: marks[0], lastChunkMs: marks.at(-1), incremental: marks.length > 1 && marks.at(-1) - marks[0] > 80, text: text.trim().split('\n') };
    const big = 'x'.repeat(256_000);
    try {
      const e2 = await fetch(`${w7.base}/echo2`, { method: 'POST', body: big, headers: { 'content-type': 'text/plain' } });
      out.echo256KB_buffered = { status: e2.status, equal: e2.status === 200 && (await e2.text()) === big };
    } catch (err) {
      out.echo256KB_buffered = { error: String(err.cause?.code ?? err.message) };
    }
    const boom = await fetch(`${w7.base}/boom`);
    const bt = await boom.text();
    out.boom = { status: boom.status, contentType: boom.headers.get('content-type'), leaked: bt.includes('secreto'), detail: JSON.parse(bt).detail };
    const dom = await fetch(`${w7.base}/domain`);
    out.domain = { status: dom.status, code: (await dom.json()).code, strangler: dom.headers.get('x-strangler-unhandled') };
    const nf = await fetch(`${w7.base}/no-existe`);
    out.notFound = { status: nf.status, strangler: nf.headers.get('x-strangler-unhandled') };
    try {
      const e = await fetch(`${w7.base}/echo`, { method: 'POST', body: big, headers: { 'content-type': 'text/plain' } });
      out.echo256KB_passthrough = { status: e.status, equal: e.status === 200 && (await e.text()) === big };
    } catch (err) {
      out.echo256KB_passthrough = { error: String(err.cause?.code ?? err.message) };
    }
    await sleep(1500);
    { const L = w7.log().split('\n'); const i = L.findIndex((l) => /already been used/.test(l)); out.log = L.slice(i, i + 9); }
    results.s7 = { ...out, control, fidelity: 'workerd local real (el mismo runtime), sin la red de Cloudflare' };
    console.log('S-7b', JSON.stringify(results.s7).slice(0, 700));
  } finally {
    w7.stop();
  }
}

save('spike-results', { env, results, generatedAt: new Date().toISOString() });
console.log('✓ resultados en', path.relative(root, path.join(rawDir, 'spike-results.json')));
process.exit(0);
