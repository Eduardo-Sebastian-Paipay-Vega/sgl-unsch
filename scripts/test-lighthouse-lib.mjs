import assert from 'node:assert/strict';
import { extraerMetricas, mediana, resumirCorridas, valorar } from './lib/lighthouse.mjs';

assert.equal(mediana([]), null);
assert.equal(mediana([3, 1, 2]), 2);
assert.equal(mediana([1, 2, 3, 4]), 2.5);
assert.equal(mediana([null, 5, undefined]), 5);

const lhr = {
  categories: { performance: { score: 0.87 } },
  audits: {
    'largest-contentful-paint': { numericValue: 2100 },
    'cumulative-layout-shift': { numericValue: 0.02 },
    'total-blocking-time': { numericValue: 340 },
    'first-contentful-paint': { numericValue: 1200 },
    'speed-index': { numericValue: 2600 },
    'total-byte-weight': { numericValue: 900000 }
  }
};
const m = extraerMetricas(lhr);
assert.equal(m.puntaje, 87);
assert.equal(m.lcpMs, 2100);
assert.equal(extraerMetricas({}).lcpMs, null);

const res = resumirCorridas([m, { ...m, lcpMs: 3000 }, { ...m, lcpMs: 2500 }]);
assert.equal(res.corridas, 3);
assert.equal(res.mediana.lcpMs, 2500);
assert.deepEqual(valorar(res.mediana), { lcp: 'bueno', cls: 'bueno', tbt: 'por mejorar' });

console.log('test-lighthouse-lib: OK');
