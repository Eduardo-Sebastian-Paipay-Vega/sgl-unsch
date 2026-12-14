#!/usr/bin/env node
/**
 * M0-07 — Línea base de latencia/errores de un origen HTTP (NestJS hoy; el mismo script mide el Worker mañana).
 * Sin dependencias (fetch nativo). Alternativa provisional a `k6` (no instalado); NO sustituye a las pruebas de carga de
 * `tests/load/`. No mide coste ni cold start de Containers (no son observables desde el repositorio).
 *
 *   BASE_URL=http://127.0.0.1:3001 [ADMIN_EMAIL=… ADMIN_PASSWORD=…] node scripts/cloud/medir-linea-base.mjs [--n 300] [--c 10] [--out ruta.json]
 */
import fs from 'node:fs';
import os from 'node:os';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : def;
};
const BASE = (process.env.BASE_URL ?? 'http://127.0.0.1:3001').replace(/\/$/, '');
const N = Number(arg('n', '300'));
const C = Number(arg('c', '10'));
const out = arg('out');

const pct = (s, p) => +s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))].toFixed(2);

async function scenario(name, path, init = {}) {
  const lat = [];
  let errors = 0;
  const statuses = {};
  const one = async () => {
    const t = performance.now();
    try {
      const res = await fetch(`${BASE}${path}`, init);
      await res.arrayBuffer();
      statuses[res.status] = (statuses[res.status] ?? 0) + 1;
      if (res.status >= 400) errors++;
    } catch {
      errors++;
      statuses.ERR = (statuses.ERR ?? 0) + 1;
    }
    lat.push(performance.now() - t);
  };
  for (let i = 0; i < 20; i++) await one(); // calentamiento (no se cuenta)
  lat.length = 0;
  errors = 0;
  Object.keys(statuses).forEach((k) => delete statuses[k]);
  let sent = 0;
  const t0 = performance.now();
  await Promise.all(
    Array.from({ length: C }, async () => {
      while (sent < N) {
        sent++;
        await one();
      }
    })
  );
  const wall = (performance.now() - t0) / 1000;
  const s = [...lat].sort((a, b) => a - b);
  return { name, path, requests: lat.length, concurrency: C, errors, statuses, rps: +(lat.length / wall).toFixed(1), p50: pct(s, 50), p95: pct(s, 95), p99: pct(s, 99), max: +s.at(-1).toFixed(2), mean: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2) };
}

const results = [];
const onlyAuth = process.argv.includes('--only-auth');
if (!onlyAuth) {
  results.push(await scenario('liveness', '/health/live'));
  results.push(await scenario('readiness', '/health/ready'));
  results.push(await scenario('resumen-salud', '/api/v1/health'));
}
// NestJS limita a 120 peticiones/60 s por IP las rutas no-salud (ThrottlerGuard): se mide en una ventana propia.
if (!onlyAuth) results.push(await scenario('anonimo-401', '/api/v1/integrity/audit-logs'));

let authNote = 'sin credenciales: escenarios autenticados omitidos';
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const login = await fetch(`${BASE}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }) });
  const cookies = login.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  if (login.ok && cookies) {
    results.push(await scenario('audit-logs-ADMIN', '/api/v1/integrity/audit-logs?pageSize=20', { headers: { cookie: cookies } }));
    authNote = 'autenticado como ADMIN sintético de la semilla local';
  } else {
    authNote = `login falló (HTTP ${login.status})`;
  }
}

const report = { generatedAt: new Date().toISOString(), base: BASE.replace(/\/\/[^/]+/, '//<origen>'), node: process.version, host: `${os.platform()} ${os.release()} · ${os.cpus().length} CPU`, n: N, concurrency: C, authNote, fidelity: 'local (mismo equipo cliente y servidor; sin red ni Container)', results };
console.table(results.map(({ name, requests, errors, statuses, rps, p50, p95, p99, max }) => ({ name, requests, errors, statuses: JSON.stringify(statuses), rps, p50, p95, p99, max })));
console.log(authNote);
if (out) fs.writeFileSync(out, JSON.stringify(report, null, 2));
