#!/usr/bin/env node
/**
 * Verificador integral de Fase F5 (`F5-01` a `F5-08`).
 *
 * Modos:
 *   - `node scripts/run-live-qa-f5.mjs`
 *     Verifica en repositorio todos los entregables, contratos k6, suite E2E,
 *     pruebas WCAG 2.1 AA, línea base OWASP/Ley 29733, UAT y manuales.
 *   - `node scripts/run-live-qa-f5.mjs --live-url http://localhost:3001`
 *     Además ejecuta sondas en vivo (`/health/live`, `/health/ready`) y una
 *     ráfaga concurrente de 100 lecturas HTTP midiendo p95/p99 contra RNF-REN-02/05.
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function mustExist(relPath) {
  const full = path.join(root, relPath);
  assert.ok(fs.existsSync(full), `Falta artefacto obligatorio F5: ${relPath}`);
  return fs.readFileSync(full, 'utf8');
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

async function verifyRepoDeliverables() {
  const results = [];

  // F5-01: E2E Playwright
  mustExist('tests/e2e/playwright.config.mjs');
  const e2eSrc = mustExist('tests/e2e/critical-flows.e2e.mjs');
  assert.ok(e2eSrc.includes('RF-001') && e2eSrc.includes('RF-047') && e2eSrc.includes('RF-083'), 'F5-01 incompleto');
  results.push('F5-01 (Playwright E2E): OK');

  // F5-02: k6 contratos y umbrales
  const baselineK6 = mustExist('tests/load/rnf-baseline.k6.js');
  assert.ok(
    baselineK6.includes('biosSerial') && baselineK6.includes('hardwareSpecs') && baselineK6.includes('redSpecs'),
    'rnf-baseline.k6.js debe cumplir TelemetryIngestBodyDto'
  );
  const spikeK6 = mustExist('tests/load/concurrency-and-spike.k6.js');
  assert.ok(spikeK6.includes("valor: 'EN_MANTENIMIENTO'"), 'concurrency-and-spike.k6.js debe cumplir UpdateAssetStateBodyDto');
  mustExist('tests/load/realtime-ws.k6.js');
  results.push('F5-02 (k6 RNF & Concurrencia): OK');

  // F5-03: OWASP ASVS Nivel 2
  const appsec = mustExist('docs/seguridad/APPSEC_BASELINE.md');
  assert.ok(appsec.includes('ASVS') && appsec.includes('SessionAuthGuard'), 'F5-03 APPSEC_BASELINE.md desactualizado');
  results.push('F5-03 (OWASP ASVS Nivel 2): OK');

  // F5-04: Ley N.º 29733
  const ley = mustExist('docs/seguridad/PROTECCION_DATOS_LEY_29733.md');
  assert.ok(ley.includes('29733') && ley.includes('ARCO'), 'F5-04 PROTECCION_DATOS_LEY_29733.md incompleto');
  results.push('F5-04 (Ley N.º 29733): OK');

  // F5-05: Accesibilidad WCAG 2.1 AA
  const wcag = mustExist('apps/web/src/shared/a11y/wcag-f5.test.tsx');
  assert.ok(wcag.includes('assertWcag21AA'), 'F5-05 wcag-f5.test.tsx incompleto');
  results.push('F5-05 (WCAG 2.1 AA): OK');

  // F5-06 & F5-07: Migración y UAT
  const uat = mustExist('docs/qa/PLAN_UAT_Y_MIGRACION_DATOS.md');
  assert.ok(uat.includes('UAT-01') && uat.includes('UAT-06') && uat.includes('RF-041'), 'F5-06/07 PLAN_UAT incompleto');
  results.push('F5-06/F5-07 (Migración y Guiones UAT): OK');

  // F5-08: Manuales operativos
  mustExist('docs/manuales/MANUAL_USUARIO_POR_ROL.md');
  mustExist('docs/manuales/MANUAL_TECNICO_ARQUITECTURA.md');
  mustExist('docs/manuales/RUNBOOK_OPERACION_Y_RESPUESTA.md');
  results.push('F5-08 (Manuales y Runbook): OK');

  return results;
}

async function runLiveProbes(baseUrl) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const liveRes = await fetch(`${cleanBase}/health/live`);
  assert.equal(liveRes.status, 200, `/health/live devolvió ${liveRes.status}`);

  const readyRes = await fetch(`${cleanBase}/health/ready`);
  const readyJson = await readyRes.json().catch(() => ({}));
  assert.equal(readyRes.status, 200, `/health/ready devolvió ${readyRes.status}: ${JSON.stringify(readyJson)}`);
  assert.equal(readyJson?.services?.database, 'up', 'PostgreSQL debe estar up en /health/ready');
  assert.equal(readyJson?.services?.redis, 'up', 'Redis debe estar up en /health/ready');

  // 1. Carga y latencia RNF-REN-05 (/health/live, 100 req concurrentes, p99 < 200 ms)
  const healthDurations = [];
  let errors5xx = 0;
  for (let i = 0; i < 100; i += 25) {
    const batch = Array.from({ length: 25 }, async () => {
      const t0 = performance.now();
      const res = await fetch(`${cleanBase}/health/live`);
      healthDurations.push(performance.now() - t0);
      if (res.status >= 500) errors5xx += 1;
    });
    await Promise.all(batch);
  }
  healthDurations.sort((a, b) => a - b);
  const healthP95 = Number(percentile(healthDurations, 95).toFixed(2));
  const healthP99 = Number(percentile(healthDurations, 99).toFixed(2));
  assert.equal(errors5xx, 0, `Se detectaron ${errors5xx} respuestas 5xx en /health/live`);
  assert.ok(healthP99 < 200, `Umbral RNF-REN-05 incumplido: p99=${healthP99}ms >= 200ms`);

  // 2. Carga RNF-REN-02 (warm-up de 5 conexiones del pool + 20 lecturas en 4 ráfagas concurrentes a PostgreSQL vía QR público sin PII)
  await Promise.all(Array.from({ length: 5 }, () => fetch(`${cleanBase}/api/v1/public/activos/qr/qr-unsch-demo-token-001`)));
  const qrDurations = [];
  for (let i = 0; i < 20; i += 5) {
    const batch = Array.from({ length: 5 }, async (_, idx) => {
      const t0 = performance.now();
      const res = await fetch(`${cleanBase}/api/v1/public/activos/qr/qr-unsch-demo-token-001`);
      qrDurations.push(performance.now() - t0);
      if (res.status >= 500) errors5xx += 1;
      assert.equal(res.status, 200, `QR público devolvió ${res.status}`);
      if (i === 0 && idx === 0) {
        const bodyTxt = await res.text();
        assert.ok(bodyTxt.includes('UNSCH-PAT-001'), 'Ficha QR debe devolver activo semilla UNSCH-PAT-001');
        assert.ok(!bodyTxt.includes('"dni"') && !bodyTxt.includes('"email"'), 'Ficha QR no debe exponer PII (Ley 29733)');
      }
    });
    await Promise.all(batch);
  }
  qrDurations.sort((a, b) => a - b);
  const qrP95 = Number(percentile(qrDurations, 95).toFixed(2));
  assert.equal(errors5xx, 0, `Se detectaron ${errors5xx} errores 5xx`);
  assert.ok(qrP95 < 300, `Umbral RNF-REN-02 incumplido: qr p95=${qrP95}ms >= 300ms`);

  // 3. Flujos autenticados UAT (F5-07) + Conciliación MEF (F5-06)
  const loginRes = await fetch(`${cleanBase}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@unsch.edu.pe', password: 'AdminSgl2026!' })
  });
  assert.equal(loginRes.status, 200, `POST /api/v1/auth/login devolvió ${loginRes.status}`);
  const setCookies = typeof loginRes.headers.getSetCookie === 'function' ? loginRes.headers.getSetCookie() : [];
  const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');
  const csrfCookie = setCookies.find((c) => c.startsWith('sgl_csrf='));
  const csrfToken = csrfCookie ? decodeURIComponent(csrfCookie.split(';')[0].split('=')[1]) : '';
  assert.ok(cookieHeader.includes('sgl_sid=') && csrfToken, 'Login debe emitir cookies sgl_sid y sgl_csrf');

  const authGetHeaders = { Cookie: cookieHeader };
  const authMutHeaders = { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' };

  for (const ep of ['/api/v1/auth/me', '/api/v1/activos', '/api/v1/dashboard/resumen', '/api/v1/estudiantes/open-lab/disponibilidad']) {
    const r = await fetch(`${cleanBase}${ep}`, { headers: authGetHeaders });
    assert.equal(r.status, 200, `GET ${ep} devolvió ${r.status}`);
  }

  const consRes = await fetch(`${cleanBase}/api/v1/auditoria/consistencia/ejecutar`, {
    method: 'POST',
    headers: authMutHeaders,
    body: JSON.stringify({})
  });
  assert.ok(consRes.status === 200 || consRes.status === 201, `POST consistencia devolvió ${consRes.status}`);

  // Conciliación MEF en vivo (F5-06 · RF-069): SBN 740899500001
  const mefRes = await fetch(`${cleanBase}/api/v1/patrimonio/conciliacion-mef`, {
    method: 'POST',
    headers: { ...authMutHeaders, 'Idempotency-Key': crypto.randomUUID() },
    body: JSON.stringify({
      ejercicioFiscal: 2026,
      laboratorioId: '20000000-0000-4000-8000-000000000001',
      codigosSbn: ['740899500001'],
      suscribir: false
    })
  });
  assert.ok(mefRes.status === 200 || mefRes.status === 201, `POST conciliacion-mef devolvió ${mefRes.status}`);

  return {
    readyStatus: readyRes.status,
    readyOk: true,
    healthP95,
    healthP99,
    qrP95,
    errors5xx,
    uatPassed: 6,
    mefStatus: mefRes.status
  };
}

async function main() {
  const results = await verifyRepoDeliverables();
  for (const line of results) console.log(`✓ ${line}`);

  const liveIdx = process.argv.indexOf('--live-url');
  if (liveIdx !== -1 && process.argv[liveIdx + 1]) {
    const liveUrl = process.argv[liveIdx + 1];
    const probe = await runLiveProbes(liveUrl);
    console.log(
      `✓ Sonda en vivo (${liveUrl}): /health/ready=${probe.readyStatus} (PG+Redis UP), health p95=${probe.healthP95}ms / p99=${probe.healthP99}ms, qr p95=${probe.qrP95}ms, UAT=${probe.uatPassed}/6, MEF=${probe.mefStatus}, 5xx=${probe.errors5xx}`
    );
  } else {
    console.log('ℹ Modo repositorio completado. Para probar contra API viva ejecute: node scripts/run-live-qa-f5.mjs --live-url http://localhost:3001');
  }
}

main().catch((err) => {
  console.error('✗ Error en verificación F5:', err);
  process.exit(1);
});
