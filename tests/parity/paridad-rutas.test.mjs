import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { auditRouteParity } from '../../scripts/cloud/paridad-rutas.mjs';

const ANEXO_A = path.resolve('docs/architecture/cloud-evolution/ANEXO_A_MATRIZ_PARIDAD_RUTAS.md');

test('E0-04 paridad real: Anexo A ↔ NestJS ↔ Workers ↔ OpenAPI pasa sin deriva (34 Worker + 2 Edge + 133 Solo NestJS)', () => {
  const res = auditRouteParity();
  assert.equal(res.ok, true, res.errors.join('\n'));
  assert.equal(res.nestCount, 169);
  assert.equal(res.anexoCount, 169);
  assert.equal(res.byStatus['Worker'], 15);
  assert.equal(res.byStatus['Worker (simplificado)'], 19);
  assert.equal(res.byStatus['Edge Gateway (R2)'], 2);
  assert.equal(res.byStatus['Solo NestJS'], 133);
});

test('E0-04 prueba negativa: falla si se cambia una fila Worker a Solo NestJS o si se declara Worker sin manejador', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sgl-parity-neg-'));
  try {
    const raw = fs.readFileSync(ANEXO_A, 'utf8');

    // Caso 1: quitar el estado Worker de una ruta que sí existe en identity-worker
    const downgradedPath = path.join(tmpDir, 'anexo-downgraded.md');
    fs.writeFileSync(
      downgradedPath,
      raw.replace('| 7 | GET | `/api/v1/auth/me` | Worker |', '| 7 | GET | `/api/v1/auth/me` | Solo NestJS |')
    );
    const res1 = auditRouteParity({ anexoPath: downgradedPath });
    assert.equal(res1.ok, false);
    assert.ok(res1.errors.some((e) => e.includes('Deriva Worker → Anexo A') && e.includes('/api/v1/auth/me')));

    // Caso 2: marcar como Worker una ruta que solo existe en NestJS
    const fakeWorkerPath = path.join(tmpDir, 'anexo-fake-worker.md');
    fs.writeFileSync(
      fakeWorkerPath,
      raw.replace('| 1 | GET | `/api/v1/auth/tenant` | Solo NestJS |', '| 1 | GET | `/api/v1/auth/tenant` | Worker |')
    );
    const res2 = auditRouteParity({ anexoPath: fakeWorkerPath });
    assert.equal(res2.ok, false);
    assert.ok(res2.errors.some((e) => e.includes('Deriva Anexo A → Worker') && e.includes('/api/v1/auth/tenant')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('E0-04 conteo dinámico de evidencias verificadas desde evidencias/<ola>/<ruta>.md', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sgl-parity-ev-'));
  try {
    const o1Dir = path.join(tmpDir, 'O1');
    fs.mkdirSync(o1Dir, { recursive: true });
    fs.writeFileSync(
      path.join(o1Dir, 'GET-api-v1-integrity-audit-logs.md'),
      `# Evidencia — GET /api/v1/integrity/audit-logs\n- Ola: O1\n\n| 1 Núcleo compartido | ✅ | ok |\n| 2 Contrato OpenAPI | ✅ | ok |\n`
    );
    const res = auditRouteParity({ evidenciasDir: tmpDir });
    assert.equal(res.ok, true, res.errors.join('\n'));
    assert.equal(res.verifiedCount, 1);
    assert.deepEqual(res.verifiedKeys, ['GET /api/v1/integrity/audit-logs']);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
