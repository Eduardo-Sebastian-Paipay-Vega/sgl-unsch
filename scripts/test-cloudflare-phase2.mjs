/**
 * Pruebas unitarias de los artefactos Cloudflare Fase 2 (`SessionDO`, `LabRoomDO`,
 * `r2-handler`, `Edge Gateway` WebSocket/Queues y `Workflows`) usando transpilación TS nativa.
 */
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadTsModule(relPath, mocks = {}) {
  const fullPath = path.join(root, relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true
    }
  });
  const mod = { exports: {} };
  const localRequire = (spec) => {
    if (spec in mocks) return mocks[spec];
    const resolved = path.resolve(path.dirname(fullPath), `${spec}.ts`);
    if (fs.existsSync(resolved)) {
      return loadTsModule(path.relative(root, resolved), mocks);
    }
    throw new Error(`Unexpected import ${spec} in ${relPath}`);
  };
  const fn = new Function('exports', 'require', 'module', outputText);
  fn(mod.exports, localRequire, mod);
  return mod.exports;
}

function makeMemoryStorage() {
  const map = new Map();
  return {
    async get(k) {
      return map.get(k);
    },
    async put(k, v) {
      map.set(k, v);
    },
    async delete(k) {
      return map.delete(k);
    }
  };
}

class FakeWebSocket {
  sent = [];
  closed = null;
  send(msg) {
    this.sent.push(msg);
  }
  close(code, reason) {
    this.closed = { code, reason };
  }
}

globalThis.WebSocketPair = function FakePair() {
  return [new FakeWebSocket(), new FakeWebSocket()];
};

const RealResponse = globalThis.Response;
globalThis.Response = class MockWorkerResponse extends RealResponse {
  constructor(body, init) {
    if (init?.status === 101) {
      super(null, { status: 200 });
      this._wsStatus = 101;
      this.webSocket = init.webSocket;
    } else {
      super(body, init);
    }
  }
  get status() {
    return this._wsStatus ?? super.status;
  }
};

const { SessionDO } = loadTsModule('infra/cloudflare/edge-gateway/src/durable-objects/session-do.ts');
const { LabRoomDO } = loadTsModule('infra/cloudflare/edge-gateway/src/durable-objects/lab-room-do.ts');
const { handleR2StorageRequest } = loadTsModule('infra/cloudflare/edge-gateway/src/r2-handler.ts');
const gatewayMod = loadTsModule('infra/cloudflare/edge-gateway/src/index.ts');
const worker = gatewayMod.default;
const { BulkAssetImportWorkflow } = loadTsModule(
  'infra/cloudflare/workflows/src/bulk-asset-import.workflow.ts'
);
const { AccreditationDossierWorkflow } = loadTsModule(
  'infra/cloudflare/workflows/src/accreditation-dossier.workflow.ts'
);

async function run() {
  // 1. SessionDO: creación, expiración por inactividad (30 min), revocación y bloqueo 5 intentos
  {
    const doInst = new SessionDO({ storage: makeMemoryStorage() });
    const now = Date.now();
    await doInst.fetch(
      new Request('https://do/session', {
        method: 'PUT',
        body: JSON.stringify({
          user: { id: 'u1', email: 'a@unsch.edu.pe', nombreCompleto: 'A', roles: ['ADMIN'], scope: {} },
          csrfToken: 'csrf',
          createdAt: now,
          lastActiveAt: now
        })
      })
    );
    const activeRes = await doInst.fetch(new Request('https://do/session'));
    assert.equal(activeRes.status, 200);

    await doInst.fetch(new Request('https://do/session', { method: 'DELETE' }));
    const revokedRes = await doInst.fetch(new Request('https://do/session'));
    assert.equal(revokedRes.status, 404);

    // Expiración 30 min inactividad
    const staleStorage = makeMemoryStorage();
    const staleDo = new SessionDO({ storage: staleStorage });
    await staleStorage.put('session', {
      user: { id: 'u1', email: 'a@unsch.edu.pe', nombreCompleto: 'A', roles: ['ADMIN'], scope: {} },
      csrfToken: 'csrf',
      createdAt: now - 10 * 60 * 1000,
      lastActiveAt: now - 31 * 60 * 1000
    });
    const expiredRes = await staleDo.fetch(new Request('https://do/session'));
    assert.equal(expiredRes.status, 401);

    // Bloqueo tras 5 intentos fallidos
    const lockDo = new SessionDO({ storage: makeMemoryStorage() });
    for (let i = 1; i <= 4; i++) {
      const r = await (await lockDo.fetch(new Request('https://do/attempts/increment', { method: 'POST' }))).json();
      assert.equal(r.locked, false);
    }
    const fifth = await (await lockDo.fetch(new Request('https://do/attempts/increment', { method: 'POST' }))).json();
    assert.equal(fifth.locked, true);
    assert.equal(fifth.attempts, 5);
  }

  // 2. LabRoomDO + WebSocket handshake (4401, 4403, replay ?lastSeq=1)
  {
    const sockets = [];
    const roomDo = new LabRoomDO({
      storage: makeMemoryStorage(),
      acceptWebSocket(ws) {
        sockets.push(ws);
      },
      getWebSockets() {
        return sockets;
      }
    });

    await roomDo.fetch(
      new Request('https://do/broadcast', {
        method: 'POST',
        body: JSON.stringify({ eventId: 'e1', type: 'T1', payload: { ok: 1 } })
      })
    );
    await roomDo.fetch(
      new Request('https://do/broadcast', {
        method: 'POST',
        body: JSON.stringify({ eventId: 'e2', type: 'T2', payload: { ok: 2 } })
      })
    );

    await roomDo.fetch(
      new Request('https://do/ws?lastSeq=1', { headers: { Upgrade: 'websocket' } })
    );
    assert.equal(sockets.length, 1);
    assert.equal(sockets[0].sent.length, 1);
    assert.equal(JSON.parse(sockets[0].sent[0]).eventId, 'e2');

    // Handshake 4401 sin cookie en worker
    const noCookieRes = await worker.fetch(
      new Request('https://edge/ws/v1/laboratorios/lab-1', { headers: { Upgrade: 'websocket' } }),
      { DEFAULT_TENANT_ID: 't1', ALLOWED_JIT_DOMAIN: 'unsch.edu.pe', SESSION_DO: {}, LAB_ROOM_DO: {}, DOMAIN_EVENTS_QUEUE: {} }
    );
    assert.equal(noCookieRes.status, 101);

    // Handshake 4403 fuera de ámbito
    const outScopeDo = new SessionDO({ storage: makeMemoryStorage() });
    await outScopeDo.fetch(
      new Request('https://do/session', {
        method: 'PUT',
        body: JSON.stringify({
          user: {
            id: 'u2',
            email: 'lab@unsch.edu.pe',
            nombreCompleto: 'Lab',
            roles: ['RESPONSABLE_LAB'],
            scope: { tenantId: 't1', laboratorioIds: ['lab-1'] }
          },
          csrfToken: 'c',
          createdAt: Date.now(),
          lastActiveAt: Date.now()
        })
      })
    );
    const forbiddenRes = await worker.fetch(
      new Request('https://edge/ws/v1/laboratorios/lab-2', {
        headers: { Upgrade: 'websocket', cookie: 'sgl_sid=sid123' }
      }),
      {
        DEFAULT_TENANT_ID: 't1',
        ALLOWED_JIT_DOMAIN: 'unsch.edu.pe',
        SESSION_DO: { idFromName: (n) => n, get: () => outScopeDo },
        LAB_ROOM_DO: {},
        DOMAIN_EVENTS_QUEUE: {}
      }
    );
    assert.equal(forbiddenRes.status, 101);
  }

  // 3. R2 Handler: HMAC válido, inválido (403) y límite 413
  {
    const bucket = new Map();
    const env = {
      R2_SIGNING_SECRET: 'secret-test-r2-unsch-2026-min32',
      EVIDENCE_R2: {
        async put(k, v) {
          bucket.set(k, v);
        },
        async get(k) {
          return bucket.has(k) ? { body: bucket.get(k), httpMetadata: { contentType: 'image/webp' } } : null;
        }
      }
    };
    const key = 'tenants/t1/evidencia_incidencia/2026-12/foto.webp';
    const exp = Math.floor(Date.now() / 1000) + 120;
    const sig = createHmac('sha256', env.R2_SIGNING_SECRET)
      .update(`PUT\n${key}\n${exp}\nimage/webp\n2097152`)
      .digest('hex');

    const okPut = await handleR2StorageRequest(
      new Request(`https://edge/api/v1/storage/r2/${encodeURIComponent(key)}?exp=${exp}&mime=image%2Fwebp&max=2097152&sig=${sig}`, {
        method: 'PUT',
        headers: { 'content-type': 'image/webp', 'content-length': '128' },
        body: 'binary-data'
      }),
      env
    );
    assert.equal(okPut.status, 201);

    const badSig = await handleR2StorageRequest(
      new Request(`https://edge/api/v1/storage/r2/${encodeURIComponent(key)}?exp=${exp}&mime=image%2Fwebp&max=2097152&sig=bad`, {
        method: 'PUT',
        headers: { 'content-type': 'image/webp', 'content-length': '128' },
        body: 'binary-data'
      }),
      env
    );
    assert.equal(badSig.status, 403);

    const tooBig = await handleR2StorageRequest(
      new Request(`https://edge/api/v1/storage/r2/${encodeURIComponent(key)}?exp=${exp}&mime=image%2Fwebp&max=2097152&sig=${sig}`, {
        method: 'PUT',
        headers: { 'content-type': 'image/webp', 'content-length': '9999999' },
        body: 'binary-data'
      }),
      env
    );
    assert.equal(tooBig.status, 413);
  }

  // 4. Workflows: BulkAssetImport (chunks de 100) y AccreditationDossier
  {
    const r2Map = new Map();
    const rows = ['codigo,nombre', ...Array.from({ length: 205 }, (_, i) => `UNSCH-${i},PC-${i}`)].join('\n');
    r2Map.set('tenants/t1/lote.csv', rows);
    const sentEvents = [];

    const wf1 = new BulkAssetImportWorkflow({
      EVIDENCE_R2: {
        async get(k) {
          return r2Map.has(k) ? { async text() { return r2Map.get(k); } } : null;
        },
        async put(k, v) {
          r2Map.set(k, v);
        }
      },
      DOMAIN_EVENTS_QUEUE: {
        async send(m) {
          sentEvents.push(m);
        }
      }
    });
    const steps1 = [];
    const r1 = await wf1.run(
      { payload: { batchId: 'b-1', tenantId: 't1', laboratorioId: 'lab-1', usuarioId: 'u1', r2ObjectKey: 'tenants/t1/lote.csv' } },
      {
        async do(name, fn) {
          steps1.push(name);
          return fn();
        }
      }
    );
    assert.equal(r1.totalRows, 205);
    assert.equal(r1.importedRows, 205);
    assert.ok(steps1.includes('import-chunk-0') && steps1.includes('import-chunk-2'));

    const wf2 = new AccreditationDossierWorkflow({
      EVIDENCE_R2: {
        async put(k, v) {
          r2Map.set(k, v);
        }
      },
      DOMAIN_EVENTS_QUEUE: {
        async send(m) {
          sentEvents.push(m);
        }
      }
    });
    const r2 = await wf2.run(
      { payload: { dossierId: 'd-1', tenantId: 't1', escuelaId: 'e-1', periodoAcademico: '2026-II', generadoPorId: 'u1' } },
      { async do(_name, fn) { return fn(); } }
    );
    assert.equal(r2.manifestKey, 'tenants/t1/dossier_acreditacion/2026-II/d-1.json');
    assert.ok(r2Map.has(r2.manifestKey));
    assert.equal(sentEvents.length, 2);
  }

  console.log('✓ Cloudflare Fase 2 (SessionDO, LabRoomDO, R2, Workflows): todas las pruebas pasaron');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
