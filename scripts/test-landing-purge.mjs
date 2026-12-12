import assert from 'node:assert/strict';
import { planLandingPurge, runLandingPurge, MAX_DELETES_PER_RUN } from '../infra/cloudflare/edge-gateway/src/landing-media-purge.ts';

const now = new Date('2026-12-12T08:00:00Z');
const daysAgo = (n) => new Date(now.getTime() - n * 86_400_000);
const a = 'hero/aaaaaaaaaaaaaaaa.webp';
const b = 'hero/bbbbbbbbbbbbbbbb.webp';
const c = 'logo/cccccccccccccccc.webp';
const manifestV2 = JSON.stringify({
  version: 2,
  slots: { logo: { src: `/api/v1/public/landing-media/${c}` } },
  collections: { hero: [{ src: `/api/v1/public/landing-media/${a}` }] }
});
const obj = (rel, d) => ({ key: `public/landing/${rel}`, uploaded: daysAgo(d) });

// Borra solo huérfanas antiguas; conserva las del manifiesto y las recientes.
{
  const plan = planLandingPurge({
    manifestText: manifestV2,
    now,
    objects: [obj(a, 90), obj(c, 90), obj(b, 90), obj('hero/dddddddddddddddd.webp', 5), { key: 'public/landing/manifest.json', uploaded: daysAgo(90) }]
  });
  assert.equal(plan.status, 'ok');
  assert.deepEqual(plan.toDelete, [`public/landing/${b}`]);
  assert.equal(plan.referenced, 2);
}
// Manifiesto ilegible, desconocido o sin imágenes: aborta sin borrar.
for (const [text, status] of [[null, 'manifest_unreadable'], ['{no json', 'manifest_unreadable'], ['{"version":9}', 'manifest_unknown_format'], ['{"version":2,"collections":{}}', 'manifest_without_images']]) {
  const plan = planLandingPurge({ manifestText: text, now, objects: [obj(b, 90)] });
  assert.equal(plan.status, status);
  assert.deepEqual(plan.toDelete, []);
}
// Tope por ejecución.
{
  const many = Array.from({ length: MAX_DELETES_PER_RUN + 5 }, (_, i) => obj(`hero/${i.toString(16).padStart(16, '0')}.webp`, 90));
  const plan = planLandingPurge({ manifestText: manifestV2, now, objects: many });
  assert.equal(plan.toDelete.length, MAX_DELETES_PER_RUN);
  assert.equal(plan.deferred, 5);
}
// dry-run no borra; apply sí.
for (const mode of ['dry-run', 'apply']) {
  const deleted = [];
  const store = new Map([['public/landing/manifest.json', manifestV2]]);
  const bucket = {
    get: async (k) => (store.has(k) ? { text: async () => store.get(k) } : null),
    list: async () => ({ objects: [obj(a, 90), obj(b, 90)], truncated: false }),
    delete: async (keys) => deleted.push(...[].concat(keys))
  };
  await runLandingPurge({ EVIDENCE_R2: bucket, LANDING_PURGE_MODE: mode }, now, () => {});
  assert.deepEqual(deleted, mode === 'apply' ? [`public/landing/${b}`] : []);
}
console.log('test-landing-purge: OK');
