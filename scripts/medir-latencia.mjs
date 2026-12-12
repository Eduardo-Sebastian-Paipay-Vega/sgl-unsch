#!/usr/bin/env node
// Medición de T-04 (Container) y T-05 (Neon) sin tocar infraestructura (solo GET de lectura).
// Uso:
//   node scripts/medir-latencia.mjs --base-url https://api.paipay.org [--muestras 30] [--espera-minutos 6] [--json]
// Con METRICS_TOKEN en el entorno (nunca como argumento) lee además GET /api/v1/health/metrics.
// No envía credenciales de usuario ni datos personales; el informe no incluye el token.
import { evaluar, resumir } from './lib/medicion.mjs';

function argumentos(argv) {
  const out = { muestras: 30, esperaMinutos: 0, json: false, baseUrl: process.env.BASE_URL ?? '' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--base-url') out.baseUrl = argv[++i] ?? '';
    else if (a === '--muestras') out.muestras = Number(argv[++i]);
    else if (a === '--espera-minutos') out.esperaMinutos = Number(argv[++i]);
    else if (a === '--json') out.json = true;
    else if (a === '--help' || a === '-h') out.ayuda = true;
    else throw new Error(`Argumento desconocido: ${a}`);
  }
  return out;
}

async function medir(url, headers = {}) {
  const t0 = performance.now();
  const res = await fetch(url, { headers, redirect: 'manual' });
  await res.arrayBuffer();
  return { ms: performance.now() - t0, status: res.status, res };
}

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const args = argumentos(process.argv.slice(2));
  if (args.ayuda || !args.baseUrl) {
    console.log('Uso: node scripts/medir-latencia.mjs --base-url <https://api...> [--muestras 30] [--espera-minutos 6] [--json]');
    process.exit(args.ayuda ? 0 : 2);
  }
  if (!Number.isInteger(args.muestras) || args.muestras < 2 || args.muestras > 500) throw new Error('--muestras debe ser un entero entre 2 y 500');
  const base = args.baseUrl.replace(/\/+$/, '');
  const ready = `${base}/health/ready`;

  let frio = null;
  if (args.esperaMinutos > 0) {
    console.error(`Esperando ${args.esperaMinutos} min para dejar que Neon se suspenda (T-05)...`);
    await dormir(args.esperaMinutos * 60_000);
    const primera = await medir(ready);
    frio = Math.round(primera.ms * 10) / 10;
  }

  const tiempos = [];
  const estados = {};
  for (let i = 0; i < args.muestras; i++) {
    const r = await medir(ready);
    tiempos.push(r.ms);
    estados[r.status] = (estados[r.status] ?? 0) + 1;
    await dormir(250);
  }
  const calientes = resumir(tiempos);

  let metricas = null;
  const token = process.env.METRICS_TOKEN;
  if (token) {
    const r = await fetch(`${base}/api/v1/health/metrics`, { headers: { 'X-Metrics-Token': token } });
    if (r.ok) {
      const cuerpo = await r.json();
      metricas = cuerpo?.data ?? cuerpo;
    } else metricas = { error: `HTTP ${r.status}` };
  }

  const lectura = evaluar({ calientes, frio, metricas: metricas?.error ? null : metricas });
  const informe = { fecha: new Date().toISOString(), base, readyEnCaliente: calientes, primeraTrasInactividadMs: frio, estados, metricas, lectura };
  if (args.json) return console.log(JSON.stringify(informe, null, 2));

  console.log(`# Medicion T-04/T-05 (${informe.fecha})\n`);
  console.log(`/health/ready en caliente: n=${calientes.n} p50=${calientes.p50} ms p95=${calientes.p95} ms max=${calientes.max} ms; estados ${JSON.stringify(estados)}`);
  console.log(`Primera consulta tras ${args.esperaMinutos} min de inactividad: ${frio === null ? 'no medida (use --espera-minutos 6)' : `${frio} ms`}`);
  console.log(metricas ? `Metricas del proceso: ${JSON.stringify(metricas)}` : 'Metricas del proceso: sin METRICS_TOKEN (solo mediciones externas)');
  console.log('\n## Lectura (decide el lider por costo)');
  for (const l of [...lectura.t04, ...lectura.t05]) console.log(`- ${l}`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
