import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifyCutoverReadiness } from '../../scripts/verify-cutover-readiness.mjs';

test('E0-07 verifyCutoverReadiness pasa con los 6 Workers reales, fallback y ROUTE_OWNERSHIP', async () => {
  const res = await verifyCutoverReadiness();
  assert.equal(res.ok, true);
  assert.equal(res.workersChecked, 6);
  assert.equal(res.totalRoutes, 169);
});

test('E0-07 prueba negativa: falla si un Worker no responde 200 en /health/ready', async () => {
  await assert.rejects(
    verifyCutoverReadiness({
      workers: {
        assets: {
          async fetch() {
            return new Response('Not Found', { status: 404 });
          }
        }
      }
    }),
    /Worker "assets" no respondió 200 en \/health\/ready/
  );
});

test('E0-07 finalCutover: falla si faltan evidencias para las 169 rutas', async () => {
  await assert.rejects(
    verifyCutoverReadiness({ finalCutover: true }),
    /Corte final bloqueado/
  );
});
