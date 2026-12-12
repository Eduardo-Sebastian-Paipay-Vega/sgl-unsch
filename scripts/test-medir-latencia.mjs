import assert from 'node:assert/strict';
import { evaluar, percentil, resumir } from './lib/medicion.mjs';

assert.equal(percentil([], 95), null);
assert.equal(percentil(Array.from({ length: 100 }, (_, i) => i + 1), 95), 95);
assert.deepEqual(resumir([10, 20, 30, 40]), { n: 4, p50: 20, p95: 40, max: 40 });

const alto = evaluar({ calientes: { p50: 800, p95: 2000 }, frio: 2600, metricas: { uptimeSeconds: 40, requests: { errors5xx: 2 }, memory: { rssMb: 900 }, dbPool: { waiting: 1, max: 10 } } });
assert.ok(alto.t04.some((l) => l.includes('standard')));
assert.ok(alto.t04.some((l) => l.includes('arranque en frio')));
assert.ok(alto.t04.some((l) => l.includes('5xx')));
assert.ok(alto.t04.some((l) => l.includes('memoria')));
assert.ok(alto.t05.some((l) => l.includes('siempre activo')));
assert.ok(alto.t05.some((l) => l.includes('esperando')));

const bajo = evaluar({ calientes: { p50: 90, p95: 200 }, frio: null, metricas: null });
assert.ok(bajo.t04[0].includes('mantener basic'));
assert.equal(bajo.t05.length, 0);

console.log('test-medir-latencia: OK');
