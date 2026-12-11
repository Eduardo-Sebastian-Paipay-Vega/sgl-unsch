/**
 * Pruebas de CHG-0008 (C-01 avisos por correo, C-02 PDF de evidencias) sin recursos de Cloudflare:
 * plantillas, reglas, consumidor de la cola, barrido, Gateway, Worker de PDF y paso del Workflow.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nodeRequire = createRequire(import.meta.url);
const cache = new Map();
const STUBS = { '@cloudflare/puppeteer': { default: { launch() { throw new Error('no browser in tests'); } } }, pg: { Pool: class {} } };

function load(relPath) {
  const full = path.resolve(root, relPath);
  if (cache.has(full)) return cache.get(full);
  const { outputText } = ts.transpileModule(fs.readFileSync(full, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }
  });
  const mod = { exports: {} };
  cache.set(full, mod.exports);
  const req = (spec) => {
    if (spec in STUBS) return STUBS[spec];
    if (!spec.startsWith('.')) return nodeRequire(spec);
    const base = path.resolve(path.dirname(full), spec.replace(/\.js$/, ''));
    for (const c of [`${base}.ts`, path.join(base, 'index.ts')]) if (fs.existsSync(c)) return load(path.relative(root, c));
    throw new Error(`Unexpected import ${spec} in ${relPath}`);
  };
  new Function('exports', 'require', 'module', outputText)(mod.exports, req, mod);
  cache.set(full, mod.exports);
  return mod.exports;
}

const N = 'infra/cloudflare/workers/notifications/src';
const { renderNotification, escapeHtml, TemplateDataError } = load(`${N}/templates.ts`);
const { dueBucket, parseNotificationMessage, eventToNotification, isAllowedRecipient } = load(`${N}/rules.ts`);
const notifier = load(`${N}/index.ts`);
const { scanTenant } = load(`${N}/scan.ts`);
const pdfWorker = load('infra/cloudflare/workers/evidence-pdf/src/index.ts');
const { renderDossierHtml } = load('infra/cloudflare/workers/evidence-pdf/src/html.ts');
const { AccreditationDossierWorkflow } = load('infra/cloudflare/workflows/src/accreditation-dossier.workflow.ts');
const gateway = load('infra/cloudflare/edge-gateway/src/index.ts').default;

const TENANT = '00000000-0000-4000-8000-000000000001';
const LAB = '11111111-1111-4111-8111-111111111111';
let passed = 0;
const test = async (name, fn) => {
  try {
    await fn();
    passed++;
    console.log(`  ok - ${name}`);
  } catch (e) {
    console.error(`  FAIL - ${name}\n${e.stack}`);
    process.exitCode = 1;
  }
};

console.log('C-01 plantillas y reglas');
await test('cada plantilla trae asunto, texto y HTML y escapa los datos', () => {
  const evil = '<script>alert(1)</script>';
  const cases = [
    { kind: 'PASSWORD_RESET', data: { nombre: evil, enlace: 'https://p.example.org/r#token=abc', minutosVigencia: 30 } },
    { kind: 'WARRANTY_EXPIRING', data: { activoCodigo: evil, proveedor: 'ACME', numeroContrato: 'C-1', fechaFin: '2027-01-10', diasRestantes: 7 } },
    { kind: 'CALIBRATION_DUE', data: { activoCodigo: evil, proximaCalibracion: '2027-01-10', diasRestantes: 0 } },
    { kind: 'STOCK_LOW', data: { codigo: 'R-1', nombre: evil, stockActual: 1, stockMinimo: 2, unidad: 'UNIDAD' } }
  ];
  for (const c of cases) {
    const r = renderNotification(c);
    assert.ok(r.subject.length > 5 && r.text.length > 20 && r.html.includes('<!doctype html>'), c.kind);
    assert.ok(!r.html.includes('<script>'), `${c.kind} sin escape`);
  }
  assert.equal(escapeHtml(`"&'`), '&quot;&amp;&#39;');
});
await test('rechaza datos incompletos y enlaces no https', () => {
  assert.throws(() => renderNotification({ kind: 'STOCK_LOW', data: { codigo: 'R-1' } }), TemplateDataError);
  assert.throws(() => renderNotification({ kind: 'PASSWORD_RESET', data: { nombre: 'A', enlace: 'http://x.org', minutosVigencia: 30 } }), TemplateDataError);
  assert.throws(() => renderNotification({ kind: 'PASSWORD_RESET', data: { nombre: 'A', enlace: 'javascript:alert(1)', minutosVigencia: 30 } }), TemplateDataError);
});
await test('tramos de aviso 30/15/7/0', () => {
  assert.deepEqual([45, 31, 30, 16, 15, 8, 7, 1, 0, -5].map(dueBucket), [null, null, 30, 30, 15, 15, 7, 7, 0, 0]);
});
await test('valida mensajes de la cola', () => {
  assert.equal(parseNotificationMessage(null), null);
  assert.equal(parseNotificationMessage({ id: 'x', kind: 'OTRO', tenantId: TENANT, to: ['a@unsch.edu.pe'], data: {} }), null);
  assert.equal(parseNotificationMessage({ id: 'x', kind: 'STOCK_LOW', tenantId: TENANT, data: {} }), null, 'sin destinatario ni audiencia');
  assert.ok(parseNotificationMessage({ id: 'x', kind: 'STOCK_LOW', tenantId: TENANT, audience: { laboratorioId: LAB }, data: { a: 1 } }));
  assert.equal(parseNotificationMessage({ id: 'x', kind: 'STOCK_LOW', tenantId: TENANT, to: ['no-es-correo'], data: {} }), null);
  assert.equal(isAllowedRecipient('a@unsch.edu.pe', 'unsch.edu.pe'), true);
  assert.equal(isAllowedRecipient('a@evil.com', 'unsch.edu.pe'), false);
  assert.equal(isAllowedRecipient('a@unsch.edu.pe.evil.com', 'unsch.edu.pe'), false);
});
await test('eventos de dominio de garantía, calibración y stock generan avisos; otros no', () => {
  const ev = (type, datos) => ({ eventId: 'e1', tenantId: TENANT, type, payload: { datos } });
  const w = eventToNotification(ev('GARANTIA_POR_VENCER', { laboratorioId: LAB, activoCodigo: 'A', proveedor: 'P', numeroContrato: 'C', fechaFin: '2027-01-01', diasRestantes: 7 }));
  assert.equal(w.kind, 'WARRANTY_EXPIRING');
  assert.equal(w.id, 'evt:e1');
  assert.equal(w.audience.laboratorioId, LAB);
  assert.equal(eventToNotification(ev('STOCK_BAJO_MINIMO', { laboratorioId: LAB, codigo: 'R' })).kind, 'STOCK_LOW');
  assert.equal(eventToNotification(ev('CALIBRACION_POR_VENCER', { laboratorioId: LAB })).kind, 'CALIBRATION_DUE');
  assert.equal(eventToNotification(ev('ACTIVO_CREADO', { laboratorioId: LAB })), null);
  assert.equal(eventToNotification(ev('STOCK_BAJO_MINIMO', {})), null);
});

console.log('C-01 consumidor de la cola');
function makeEnv(overrides = {}) {
  const sent = [];
  const kv = new Map();
  const env = {
    DEFAULT_TENANT_ID: TENANT,
    MAIL_FROM: 'no-responder@paipay.org',
    MAIL_FROM_NAME: 'SGL-UNSCH',
    MAIL_ALLOWED_DOMAIN: 'unsch.edu.pe',
    EMAIL: { send: async (m) => { sent.push(m); return { messageId: 'm1' }; } },
    CONFIG_KV: { get: async (k) => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); } },
    ...overrides
  };
  return { env, sent, kv };
}
const msg = (body, attempts = 1) => ({ body, attempts });
const reset = { id: 'pwreset:1', kind: 'PASSWORD_RESET', tenantId: TENANT, to: ['ana@unsch.edu.pe'], data: { nombre: 'Ana', enlace: 'https://p.example.org/r#token=abc', minutosVigencia: 30 } };

await test('envía el correo de recuperación y no lo repite (idempotencia)', async () => {
  const { env, sent } = makeEnv();
  assert.equal(await notifier.processMessage(msg(reset), env), 'ack');
  assert.equal(await notifier.processMessage(msg(reset), env), 'ack');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'ana@unsch.edu.pe');
  assert.deepEqual(sent[0].from, { email: 'no-responder@paipay.org', name: 'SGL-UNSCH' });
  assert.ok(sent[0].text && sent[0].html);
});
await test('descarta destinatarios fuera del dominio y mensajes inválidos', async () => {
  const { env, sent } = makeEnv();
  assert.equal(await notifier.processMessage(msg({ ...reset, to: ['ana@gmail.com'] }), env), 'ack');
  assert.equal(await notifier.processMessage(msg({ nada: true }), env), 'ack');
  assert.equal(await notifier.processMessage(msg({ ...reset, data: { nombre: 'A' } }), env), 'ack');
  assert.equal(sent.length, 0);
});
await test('error transitorio reintenta; error permanente descarta', async () => {
  const transient = makeEnv({ EMAIL: { send: async () => { throw Object.assign(new Error('x'), { code: 'E_INTERNAL_SERVER_ERROR' }); } } });
  assert.equal(await notifier.processMessage(msg(reset), transient.env), 'retry');
  assert.equal(transient.kv.size, 0);
  const permanent = makeEnv({ EMAIL: { send: async () => { throw Object.assign(new Error('x'), { code: 'E_RECIPIENT_SUPPRESSED' }); } } });
  assert.equal(await notifier.processMessage(msg(reset), permanent.env), 'ack');
});
await test('el token de recuperación se descarta tras 3 intentos fallidos (sin DLQ)', async () => {
  const { env } = makeEnv({ EMAIL: { send: async () => { throw Object.assign(new Error('x'), { code: 'E_RATE_LIMIT_EXCEEDED' }); } } });
  assert.equal(await notifier.processMessage(msg(reset, 2), env), 'retry');
  assert.equal(await notifier.processMessage(msg(reset, 3), env), 'ack');
});
await test('avisos por laboratorio resuelven destinatarios por rol y ámbito (RLS del tenant)', async () => {
  const queries = [];
  const client = {
    query: async (sql, values) => {
      queries.push({ sql, values });
      if (/set_config/.test(sql)) return { rows: [] };
      if (/FROM laboratorios l/.test(sql)) return { rows: [{ email: 'Resp@unsch.edu.pe', nombre_completo: 'R' }, { email: 'x@externo.com', nombre_completo: 'X' }] };
      return { rows: [] };
    },
    release() {}
  };
  const pool = { connect: async () => client, query: client.query, end: async () => {} };
  const { env, sent } = makeEnv({ POOL: pool });
  const stock = { id: 'stock:1:2026-W50', kind: 'STOCK_LOW', tenantId: TENANT, audience: { laboratorioId: LAB }, data: { codigo: 'R-1', nombre: 'Fuente', stockActual: 1, stockMinimo: 2, unidad: 'UNIDAD' } };
  assert.equal(await notifier.processMessage(msg(stock), env), 'ack');
  assert.deepEqual(sent.map((s) => s.to), ['resp@unsch.edu.pe']);
  assert.ok(queries.some((q) => /set_config\('app.tenant_id'/.test(q.sql)), 'fija el tenant');
  assert.ok(queries.some((q) => q.values?.[0] === LAB));
});
await test('backoff exponencial acotado', () => {
  assert.deepEqual([1, 2, 3, 10].map(notifier.backoffSeconds), [30, 60, 120, 3600]);
});

console.log('C-01 barrido diario');
await test('el barrido genera avisos con identificadores estables por tramo', async () => {
  const client = {
    query: async (sql) => {
      if (/garantias_contratos/.test(sql)) return { rows: [{ id: 'g1', laboratorio_id: LAB, activo_codigo: 'A-1', proveedor: 'P', numero_contrato: 'C', fecha_fin: '2027-01-05', dias: 6 }, { id: 'g2', laboratorio_id: LAB, activo_codigo: 'A-2', proveedor: 'P', numero_contrato: 'C', fecha_fin: '2027-02-05', dias: 40 }] };
      if (/calibraciones_metrologia/.test(sql)) return { rows: [{ id: 'c1', laboratorio_id: LAB, activo_codigo: 'M-1', proxima: '2026-12-01', dias: -10 }] };
      return { rows: [{ id: 's1', laboratorio_id: LAB, codigo: 'R-1', nombre: 'Fuente', stock_actual: 0, stock_minimo: 2, unidad: 'UNIDAD', semana: '2026-W50' }] };
    }
  };
  const out = await scanTenant(client, TENANT);
  assert.deepEqual(out.map((m) => m.id), ['warranty:g1:7', 'calibration:c1:0', 'stock:s1:2026-W50']);
  for (const m of out) assert.ok(parseNotificationMessage(m), `${m.id} válido`);
  for (const m of out) renderNotification(m);
});
await test('el cron encola por tramos de 100', async () => {
  const batches = [];
  const rows = Array.from({ length: 230 }, (_, i) => ({ id: `s${i}`, laboratorio_id: LAB, codigo: 'R', nombre: 'N', stock_actual: 0, stock_minimo: 1, unidad: 'U', semana: '2026-W50' }));
  const client = {
    query: async (sql) => (/FROM tenants/.test(sql) ? { rows: [{ id: TENANT }] } : /repuestos_almacen/.test(sql) ? { rows } : { rows: [] }),
    release() {}
  };
  const pool = { connect: async () => client, query: client.query, end: async () => {} };
  const { env } = makeEnv({ POOL: pool, NOTIFICATIONS_QUEUE: { send: async () => {}, sendBatch: async (b) => { batches.push(b.length); } } });
  assert.deepEqual(await notifier.enqueueScan(env), { queued: 230 });
  assert.deepEqual(batches, [100, 100, 30]);
});

console.log('C-01 Gateway');
await test('ingesta de recuperación: exige secreto, solo PASSWORD_RESET y encola', async () => {
  const queued = [];
  const env = { DEFAULT_TENANT_ID: TENANT, ALLOWED_JIT_DOMAIN: 'unsch.edu.pe', EDGE_INTERNAL_SECRET: 'secret-secret-secret', NOTIFICATIONS_QUEUE: { send: async (m) => { queued.push(m); } }, DOMAIN_EVENTS_QUEUE: { send: async () => {} } };
  const call = (body, secret) => gateway.fetch(new Request('https://x.test/internal/notifications/ingest', { method: 'POST', headers: { 'content-type': 'application/json', ...(secret ? { 'x-edge-secret': secret } : {}) }, body: JSON.stringify(body) }), env, {});
  assert.equal((await call(reset, undefined)).status, 401);
  assert.equal((await call({ ...reset, kind: 'STOCK_LOW' }, 'secret-secret-secret')).status, 400);
  assert.equal((await call(reset, 'secret-secret-secret')).status, 202);
  assert.equal(queued.length, 1);
  const noQueue = await gateway.fetch(new Request('https://x.test/internal/notifications/ingest', { method: 'POST', headers: { 'x-edge-secret': 'secret-secret-secret' }, body: JSON.stringify(reset) }), { ...env, NOTIFICATIONS_QUEUE: undefined }, {});
  assert.equal(noQueue.status, 503);
});
await test('el consumidor del Gateway reenvía eventos de garantía/calibración/stock a la cola de avisos', async () => {
  const queued = [];
  const acked = [];
  const env = { DEFAULT_TENANT_ID: TENANT, ALLOWED_JIT_DOMAIN: 'unsch.edu.pe', NOTIFICATIONS_QUEUE: { send: async (m) => { queued.push(m); } } };
  const mk = (eventId, type, datos) => ({ body: { eventId, tenantId: TENANT, type, payload: { datos } }, ack() { acked.push(eventId); }, retry() { acked.push(`retry:${eventId}`); } });
  await gateway.queue({ messages: [mk('e1', 'STOCK_BAJO_MINIMO', { laboratorioId: LAB, codigo: 'R', nombre: 'N', stockActual: 0, stockMinimo: 1, unidad: 'U' }), mk('e2', 'ACTIVO_CREADO', { laboratorioId: LAB })] }, env);
  assert.equal(queued.length, 1);
  assert.equal(queued[0].kind, 'STOCK_LOW');
  assert.deepEqual(acked, ['e1', 'e2']);
});

console.log('C-02 PDF de evidencias');
const manifest = { dossierId: 'd-1', tenantId: TENANT, periodoAcademico: '2026-II', generadoEn: '2026-12-11T10:00:00Z', secciones: { inventory: { total: 2, activos: [{ codigo: 'A-1', estado: '<b>OPERATIVO</b>' }, { codigo: 'A-2', estado: null }] }, maintenance: {}, sst: { cumplimiento: { inspecciones: 3, observadas: false } } } };
await test('el HTML del dossier es autocontenido y escapa los valores', () => {
  const html = renderDossierHtml(manifest);
  assert.ok(html.includes('Inventario de activos') && html.includes('Seguridad y salud en el trabajo'));
  assert.ok(html.includes('&lt;b&gt;OPERATIVO&lt;/b&gt;') && !html.includes('<b>OPERATIVO'));
  assert.ok(!/<script|<img|<link|src=|href=|url\(/i.test(html), 'sin recursos externos');
  assert.ok(html.includes('2026-II'));
});
const pdfEnv = (extra = {}) => {
  const store = new Map([[`tenants/${TENANT}/dossier_acreditacion/2026-II/d-1.json`, JSON.stringify(manifest)]]);
  const puts = [];
  return {
    puts,
    env: {
      EDGE_INTERNAL_SECRET: 'secret-secret-secret',
      EVIDENCE_R2: { get: async (k) => (store.has(k) ? { text: async () => store.get(k) } : null), put: async (k, v, o) => { puts.push({ k, bytes: v.byteLength, o }); } },
      PDF_ENGINE: async () => new TextEncoder().encode('%PDF-1.7 fake'),
      ...extra
    }
  };
};
const pdfCall = (env, body, secret = 'secret-secret-secret') => pdfWorker.handleRequest(new Request('https://x.test/internal/evidence-pdf', { method: 'POST', headers: { 'x-edge-secret': secret }, body: JSON.stringify(body) }), env);
const goodBody = { tenantId: TENANT, periodoAcademico: '2026-II', dossierId: 'd-1' };
await test('genera y guarda el PDF junto al manifiesto', async () => {
  const { env, puts } = pdfEnv();
  const res = await pdfCall(env, goodBody);
  assert.equal(res.status, 200);
  const out = await res.json();
  assert.equal(out.pdfKey, `tenants/${TENANT}/dossier_acreditacion/2026-II/d-1.pdf`);
  assert.equal(puts[0].k, out.pdfKey);
  assert.equal(puts[0].o.httpMetadata.contentType, 'application/pdf');
});
await test('exige secreto y valida identificadores (sin claves arbitrarias de R2)', async () => {
  const { env } = pdfEnv();
  assert.equal((await pdfCall(env, goodBody, 'otro')).status, 401);
  assert.equal((await pdfCall(env, { ...goodBody, dossierId: '../../otro' })).status, 400);
  assert.equal((await pdfCall(env, { ...goodBody, periodoAcademico: 'x/y' })).status, 400);
  assert.equal((await pdfCall(env, { ...goodBody, dossierId: 'no-existe' })).status, 404);
});
await test('rechaza un manifiesto de otro tenant y reporta navegador ausente', async () => {
  const { env } = pdfEnv();
  const other = JSON.stringify({ ...manifest, tenantId: '22222222-2222-4222-8222-222222222222' });
  env.EVIDENCE_R2.get = async () => ({ text: async () => other });
  assert.equal((await pdfCall(env, goodBody)).status, 422);
  const noBrowser = pdfEnv({ PDF_ENGINE: undefined });
  assert.equal((await pdfCall(noBrowser.env, goodBody)).status, 503);
});
await test('el Workflow del dossier agrega el PDF y sigue válido si falla', async () => {
  const step = { do: async (_n, fn) => fn() };
  const sent = [];
  const base = {
    EVIDENCE_R2: { put: async () => {} },
    DOMAIN_EVENTS_QUEUE: { send: async (m) => { sent.push(m); } },
    DOSSIER_COLLECTOR: { gatherInventory: async () => ({}), gatherMaintenanceMetrology: async () => ({}), gatherSstCompliance: async () => ({}) },
    EDGE_INTERNAL_SECRET: 's'
  };
  const ev = { payload: { dossierId: 'd-1', tenantId: TENANT, escuelaId: 'e', periodoAcademico: '2026-II', generadoPorId: 'u' } };
  const ok = await new AccreditationDossierWorkflow({ ...base, EVIDENCE_PDF_SVC: { fetch: async () => Response.json({ pdfKey: 'k.pdf' }) } }).run(ev, step);
  assert.equal(ok.pdfKey, 'k.pdf');
  assert.equal(sent.at(-1).payload.pdfKey, 'k.pdf');
  const failed = await new AccreditationDossierWorkflow({ ...base, EVIDENCE_PDF_SVC: { fetch: async () => new Response('x', { status: 502 }) } }).run(ev, step);
  assert.deepEqual(failed, { dossierId: 'd-1', manifestKey: `tenants/${TENANT}/dossier_acreditacion/2026-II/d-1.json` });
  const none = await new AccreditationDossierWorkflow(base).run(ev, step);
  assert.equal(none.pdfKey, undefined);
});

console.log(`\n${passed} pruebas de CHG-0008 correctas${process.exitCode ? ' (HAY FALLOS)' : ''}`);
