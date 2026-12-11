/**
 * Pruebas unitarias de los artefactos Cloudflare Fase 2 (`SessionDO`, `LabRoomDO`,
 * `r2-handler`, `Edge Gateway` WebSocket/Queues y `Workflows`) usando transpilación TS nativa.
 */
import assert from 'node:assert/strict';
import * as nodeCrypto from 'node:crypto';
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
const { handleLandingMediaRequest, resolveLandingMediaKey } = loadTsModule(
  'infra/cloudflare/edge-gateway/src/landing-media-handler.ts'
);
const gatewayMod = loadTsModule('infra/cloudflare/edge-gateway/src/index.ts');
const worker = gatewayMod.default;
const { BulkAssetImportWorkflow } = loadTsModule(
  'infra/cloudflare/workflows/src/bulk-asset-import.workflow.ts'
);
const persistence = loadTsModule('infra/cloudflare/workflows/src/hyperdrive-persistence.ts', {
  'node:crypto': nodeCrypto,
  pg: { Pool: class {} }
});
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

  // 3b. Imágenes públicas del landing: solo prefijo public/landing/, caché inmutable y manifiesto vacío por defecto
  {
    assert.equal(resolveLandingMediaKey('/api/v1/public/landing-media/../tenants/x'), null);
    assert.equal(resolveLandingMediaKey('/api/v1/public/landing-media/hero/abc.webp'), null);
    assert.deepEqual(resolveLandingMediaKey('/api/v1/public/landing-media/hero/0123456789abcdef.webp'), {
      key: 'public/landing/hero/0123456789abcdef.webp',
      kind: 'image'
    });
    const objects = new Map([['public/landing/hero/0123456789abcdef.webp', 'webp-bytes']]);
    const reads = [];
    const env = {
      EVIDENCE_R2: {
        async get(k) {
          reads.push(k);
          return objects.has(k) ? { body: objects.get(k), httpEtag: '"e1"' } : null;
        }
      }
    };
    const store = new Map();
    const cache = {
      async match(req) {
        return store.get(req.url)?.clone();
      },
      async put(req, res) {
        store.set(req.url, res);
      }
    };
    const img = await handleLandingMediaRequest(
      new Request('https://edge/api/v1/public/landing-media/hero/0123456789abcdef.webp'),
      env,
      cache
    );
    assert.equal(img.status, 200);
    assert.equal(img.headers.get('content-type'), 'image/webp');
    assert.match(img.headers.get('cache-control'), /immutable/);
    assert.equal(await img.text(), 'webp-bytes');
    const again = await handleLandingMediaRequest(
      new Request('https://edge/api/v1/public/landing-media/hero/0123456789abcdef.webp'),
      env,
      cache
    );
    assert.equal(again.status, 200);
    assert.equal(reads.length, 1, 'la segunda lectura sale de la caché del borde');

    const manifest = await handleLandingMediaRequest(new Request('https://edge/api/v1/public/landing-media/manifest.json'), env, undefined);
    assert.equal(manifest.status, 200);
    assert.deepEqual((await manifest.json()).slots, {});
    assert.match(manifest.headers.get('cache-control'), /max-age=30/);

    const outside = await handleLandingMediaRequest(new Request('https://edge/api/v1/public/landing-media/evidencias.pdf'), env, undefined);
    assert.equal(outside.status, 404);
    const write = await handleLandingMediaRequest(
      new Request('https://edge/api/v1/public/landing-media/manifest.json', { method: 'PUT', body: '{}' }),
      env,
      undefined
    );
    assert.equal(write.status, 405);
  }

  // 4. Workflows: BulkAssetImport (chunks de 100) y AccreditationDossier
  {
    const r2Map = new Map();
    const rows = ['codigo,nombre', ...Array.from({ length: 205 }, (_, i) => `UNSCH-${i},PC-${i}`)].join('\n');
    r2Map.set('tenants/t1/lote.csv', rows);
    const sentEvents = [];

    const wf1 = new BulkAssetImportWorkflow({
      CHUNK_IMPORTER: async (chunk) => chunk.length,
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

    const noImporter = new BulkAssetImportWorkflow({
      EVIDENCE_R2: { async get() { return { async text() { return 'codigo,nombre\nA-1,PC-1'; } }; }, async put() {} },
      DOMAIN_EVENTS_QUEUE: { async send() {} }
    });
    await assert.rejects(
      noImporter.run(
        { payload: { batchId: 'b-no-importer', tenantId: 't1', laboratorioId: 'lab-1', usuarioId: 'u1', r2ObjectKey: 'lote.csv' } },
        { async do(_name, fn) { return fn(); } }
      ),
      /CHUNK_IMPORTER_NOT_CONFIGURED/
    );

    const wf2 = new AccreditationDossierWorkflow({
      DOSSIER_COLLECTOR: {
        async gatherInventory() { return { count: 0 }; },
        async gatherMaintenanceMetrology() { return { count: 0 }; },
        async gatherSstCompliance() { return { count: 0 }; }
      },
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

    const noCollector = new AccreditationDossierWorkflow({
      EVIDENCE_R2: { async put() {} },
      DOMAIN_EVENTS_QUEUE: { async send() {} }
    });
    await assert.rejects(
      noCollector.run(
        { payload: { dossierId: 'd-no-collector', tenantId: 't1', escuelaId: 'e-1', periodoAcademico: '2026-II', generadoPorId: 'u1' } },
        { async do(_name, fn) { return fn(); } }
      ),
      /DOSSIER_COLLECTOR_NOT_CONFIGURED/
    );
  }

  // 5. Persistencia Hyperdrive de Workflows: importador idempotente por bloque y recolector del dossier
  {
    const TENANT = '00000000-0000-4000-8000-000000000001';
    const LAB = '11111111-1111-4111-8111-111111111111';
    const USER = '22222222-2222-4222-8222-222222222222';
    const ESCUELA = '33333333-3333-4333-8333-333333333333';

    function makeFakePool(handler) {
      const log = [];
      const idem = new Map();
      const client = {
        async query(text, values = []) {
          log.push({ text, values });
          const custom = handler?.(text, values, idem);
          if (custom) return custom;
          if (/^(BEGIN|COMMIT|ROLLBACK)/.test(text) || text.includes('set_config')) return { rows: [] };
          if (text.includes('INSERT INTO idempotencia_operaciones')) {
            if (idem.has(values[0])) return { rows: [] };
            idem.set(values[0], { estado: 'EN_PROCESO', hash_peticion: values[3], cuerpo_respuesta: null });
            return { rows: [{ clave: values[0] }] };
          }
          if (text.includes('SELECT estado, hash_peticion')) return { rows: idem.has(values[0]) ? [idem.get(values[0])] : [] };
          if (text.includes('UPDATE idempotencia_operaciones')) {
            Object.assign(idem.get(values[0]), { estado: 'COMPLETADA', cuerpo_respuesta: JSON.parse(values[1]) });
            return { rows: [] };
          }
          if (text.includes('FROM lotes_importacion')) return { rows: [] };
          if (text.includes('INSERT INTO activos')) return { rows: [] };
          throw new Error(`SQL inesperado: ${text}`);
        },
        release() {}
      };
      return { log, idem, pool: { async connect() { return client; }, async query() { return { rows: [] }; }, async end() {} } };
    }

    const header = ['codigoInstitucional', 'categoria', 'marca', 'modelo', 'numeroSerie', 'posicionFisica'];
    const chunk = ['unsch-lab-001,computadora,Lenovo,"ThinkCentre, M70q",SN1,Mesa 1', 'UNSCH-LAB-002,COMPUTADORA,HP,ProDesk,,Mesa 2'];
    const meta = { tenantId: TENANT, laboratorioId: LAB, usuarioId: USER, batchId: 'b-1', idempotencyKey: 'b-1:chunk:0', header, firstRowNumber: 2 };

    const { log, pool } = makeFakePool();
    const importer = persistence.createHyperdriveChunkImporter(pool);
    assert.equal(await importer(chunk, meta), 2);
    const inserts = log.filter((q) => q.text.includes('INSERT INTO activos'));
    assert.equal(inserts.length, 2);
    assert.deepEqual(inserts[0].values.slice(0, 6), [TENANT, 'UNSCH-LAB-001', null, 'COMPUTADORA', 'Lenovo', 'ThinkCentre, M70q']);
    assert.equal(inserts[1].values[6], null, 'numeroSerie vacío se guarda como NULL');
    assert.ok(log.some((q) => q.text.includes("set_config('app.tenant_id'") && q.values[0] === TENANT));

    // Reintento del paso durable: no vuelve a insertar y devuelve el resultado guardado
    assert.equal(await importer(chunk, meta), 2);
    assert.equal(log.filter((q) => q.text.includes('INSERT INTO activos')).length, 2);

    // Misma clave con otro contenido: conflicto
    await assert.rejects(importer([chunk[0]], meta), /BULK_IMPORT_IDEMPOTENCY_CONFLICT/);

    // Filas inválidas: rechaza el bloque completo con número de fila
    await assert.rejects(
      importer(['UNSCH-LAB-010,COMPUTADORA,,X', 'UNSCH-LAB-010,COMPUTADORA,HP,Y'], { ...meta, idempotencyKey: 'b-1:chunk:9', firstRowNumber: 902 }),
      (err) => err.code === 'BULK_IMPORT_INVALID_ROWS' && err.errores[0].fila === 902
    );
    await assert.rejects(importer(chunk, { ...meta, header: ['codigo', 'nombre'] }), /falta la columna obligatoria/);
    await assert.rejects(importer(chunk, { ...meta, laboratorioId: 'lab-1' }), /BULK_IMPORT_INVALID_IDS/);

    assert.match(persistence.idempotencyKeyToUuid('b-1:chunk:0'), /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.equal(persistence.idempotencyKeyToUuid('x'), persistence.idempotencyKeyToUuid('x'));

    // Recolector del dossier
    const counts = {
      'FROM escuelas': { rows: [{ id: ESCUELA, codigo_oficial: 'IS', nombre: 'Ingeniería de Sistemas' }] },
      'aforo': { rows: [{ total: '3', activos: '2', aforo: '90' }] },
      'en_mantenimiento': { rows: [{ total: '40', operativos: '30', en_falla: '6', en_mantenimiento: '4', baja_en_tramite: '1' }] },
      'ordenes_mantenimiento_preventivo': { rows: [{ total: '10', completados: '8', exitosos: '7', vencidos: '1' }] },
      'mantenimientos_correctivos': { rows: [{ total: '5', exitosos: '4', minutos: '92.4' }] },
      'calibraciones_metrologia': { rows: [{ equipos: '4', vigentes: '3', vencidas: '1', no_conformes: '0', certificados: '4' }] },
      'inspecciones_dispositivos_sst': { rows: [{ total: '12', conformes: '9' }] },
      'dispositivos_emergencia_sst\n': { rows: [{ total: '6', vigentes: '5', observados: '1', vencidos: '0' }] },
      'verificaciones_epp_practica': { rows: [{ total: '20', conformes: '19' }] },
      'hojas_seguridad_msds': { rows: [{ vigentes: '15' }] }
    };
    const dossierPool = makeFakePool((text) => {
      if (/^(BEGIN|COMMIT|ROLLBACK)/.test(text) || text.includes('set_config')) return null;
      for (const [needle, res] of Object.entries(counts)) {
        if (res && text.includes(needle)) return res;
      }
      return null;
    });
    const collector = persistence.createHyperdriveDossierCollector(dossierPool.pool);
    const inv = await collector.gatherInventory(TENANT, ESCUELA);
    assert.equal(inv.totalActivos, 40);
    assert.equal(inv.porcentajeOperatividad, 75);
    assert.equal(inv.aforoTotal, 90);
    const mm = await collector.gatherMaintenanceMetrology(TENANT, ESCUELA);
    assert.equal(mm.cumplimientoPreventivo, 80);
    assert.equal(mm.duracionMediaCorrectivoMin, 92);
    assert.equal(mm.porcentajeCalibracionVigente, 75);
    const sst = await collector.gatherSstCompliance(TENANT, ESCUELA);
    assert.equal(sst.porcentajeInspeccionesConformes, 75);
    assert.equal(sst.porcentajeConformidadEpp, 95);
    assert.equal(sst.hojasMsdsVigentes, 15);

    const missing = makeFakePool((text) => (text.includes('FROM escuelas') ? { rows: [] } : null));
    await assert.rejects(
      persistence.createHyperdriveDossierCollector(missing.pool).gatherInventory(TENANT, ESCUELA),
      /DOSSIER_ESCUELA_NOT_FOUND/
    );
    assert.ok(missing.log.some((q) => q.text === 'ROLLBACK'), 'el error revierte la transacción');
  }

  // T-03: el Container ve un host interno de sesión solo si existe el Service Binding al Gateway.
  {
    const { resolveSessionBaseUrl, INTERNAL_SESSION_URL, INTERNAL_SESSION_HOST } = loadTsModule(
      'infra/cloudflare/api-container/src/session-url.ts'
    );
    assert.equal(resolveSessionBaseUrl('https://api.paipay.org', true), INTERNAL_SESSION_URL);
    assert.equal(resolveSessionBaseUrl('https://api.paipay.org', false), 'https://api.paipay.org');
    assert.equal(resolveSessionBaseUrl(undefined, true), undefined, 'sin sesiones en DO no se inventa URL');
    assert.equal(INTERNAL_SESSION_URL, `http://${INTERNAL_SESSION_HOST}`);
  }

  console.log('✓ Cloudflare Fase 2 (SessionDO, LabRoomDO, R2, Workflows): todas las pruebas pasaron');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
