/**
 * @frontend-first-stub
 * Persistencia LOCAL de SCR-037 `/inventario-movil` (RF-065) sobre la API nativa
 * `indexedDB` (sin librerías). No habla con la red: eso es `mobile-inventory.adapter.ts`.
 *
 * Base `sgl_unsch_offline_v1` (versión 1):
 *  - `offline_pack_assets` keyPath `codigo_institucional`; índices `by_token` (token_publico_qr)
 *    y `by_laboratorio` (laboratorio_id).
 *  - `scan_queue` keyPath `id_local`; índices `by_idempotency` (ÚNICO: deduplicación
 *    determinista `${jornada_id}:${codigo_escaneado}`), `by_laboratorio`, `by_jornada`.
 *  - `meta` keyPath `clave` (última descarga y jornada activa por sala).
 * Nunca se guardan credenciales, cookies ni tokens de sesión.
 * En SSR o navegadores sin IndexedDB, `isOfflineDbSupported()` devuelve false y las
 * operaciones rechazan con `OfflineDbUnsupportedError`.
 */
import type { EstadoLecturaLocal, OfflinePackAssetDTO, ScanQueueRecord } from './mobile-inventory.types';

export const OFFLINE_DB_NAME = 'sgl_unsch_offline_v1';
const DB_VERSION = 1;
const STORE_PACK = 'offline_pack_assets';
const STORE_QUEUE = 'scan_queue';
const STORE_META = 'meta';

export class OfflineDbUnsupportedError extends Error {
  constructor() {
    super('Este navegador no permite almacenamiento local (IndexedDB). Use Chrome, Edge, Firefox o Safari actualizados y fuera del modo privado.');
    this.name = 'OfflineDbUnsupportedError';
  }
}

export interface PackMeta {
  laboratorio_id: string;
  descargado_en: string;
  generado_en: string;
  total_activos: number;
}

export interface JornadaMeta {
  laboratorio_id: string;
  jornada_id: string;
  iniciada_en: string;
}

export interface LabCounters {
  total: number;
  verificados: number;
  pendientes: number;
  lecturas: number;
}

export type AddScanResult =
  | { status: 'inserted'; record: ScanQueueRecord }
  | { status: 'duplicate'; record: ScanQueueRecord };

export interface OfflineDb {
  replacePack(laboratorioId: string, activos: OfflinePackAssetDTO[], indice: OfflinePackAssetDTO[], generadoEn: string): Promise<PackMeta>;
  getPackMeta(laboratorioId: string): Promise<PackMeta | null>;
  /** Busca por código institucional (exacto o en mayúsculas) o por token público QR. */
  findAsset(codigo: string): Promise<OfflinePackAssetDTO | null>;
  getOrCreateJornada(laboratorioId: string): Promise<JornadaMeta>;
  addScan(input: {
    codigo_escaneado: string;
    laboratorio_id: string;
    jornada_id: string;
    estado_local: EstadoLecturaLocal;
    asset: OfflinePackAssetDTO | null;
  }): Promise<AddScanResult>;
  listRecentScans(laboratorioId: string, limit: number): Promise<ScanQueueRecord[]>;
  listPending(laboratorioId: string): Promise<ScanQueueRecord[]>;
  /** Marca como sincronizadas SOLO las lecturas confirmadas por el servidor. */
  markSynced(idempotencyKeys: readonly string[]): Promise<number>;
  counters(laboratorioId: string, jornadaId: string): Promise<LabCounters>;
}

export function isOfflineDbSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined' && window.indexedDB !== null;
}

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error('Error de IndexedDB'));
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Transacción IndexedDB fallida'));
    tx.onabort = () => reject(tx.error ?? new Error('Transacción IndexedDB abortada'));
  });
}

function newLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `loc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!isOfflineDbSupported()) return Promise.reject(new OfflineDbUnsupportedError());
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let open: IDBOpenDBRequest;
    try {
      open = window.indexedDB.open(OFFLINE_DB_NAME, DB_VERSION);
    } catch {
      reject(new OfflineDbUnsupportedError());
      return;
    }
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(STORE_PACK)) {
        const s = db.createObjectStore(STORE_PACK, { keyPath: 'codigo_institucional' });
        s.createIndex('by_token', 'token_publico_qr', { unique: false });
        s.createIndex('by_laboratorio', 'laboratorio_id', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        const s = db.createObjectStore(STORE_QUEUE, { keyPath: 'id_local' });
        s.createIndex('by_idempotency', 'idempotency_key', { unique: true });
        s.createIndex('by_laboratorio', 'laboratorio_id', { unique: false });
        s.createIndex('by_jornada', 'jornada_id', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'clave' });
      }
    };
    open.onsuccess = () => {
      const db = open.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    open.onerror = () => {
      dbPromise = null;
      reject(open.error ?? new OfflineDbUnsupportedError());
    };
    open.onblocked = () => {
      dbPromise = null;
      reject(new Error('La base local está bloqueada por otra pestaña. Cierre las demás pestañas de la terminal.'));
    };
  });
  return dbPromise;
}

type MetaRow<T> = { clave: string; valor: T };

async function getMeta<T>(clave: string): Promise<T | null> {
  const db = await openDb();
  const row = await req(db.transaction(STORE_META, 'readonly').objectStore(STORE_META).get(clave) as IDBRequest<MetaRow<T> | undefined>);
  return row ? row.valor : null;
}

const packKey = (lab: string) => `pack:${lab}`;
const jornadaKey = (lab: string) => `jornada:${lab}`;

class IndexedDbOfflineStore implements OfflineDb {
  async replacePack(laboratorioId: string, activos: OfflinePackAssetDTO[], indice: OfflinePackAssetDTO[], generadoEn: string): Promise<PackMeta> {
    const db = await openDb();
    const tx = db.transaction([STORE_PACK, STORE_META], 'readwrite');
    const pack = tx.objectStore(STORE_PACK);
    // Limpia los bienes previos de la sala (bajas o traslados desde la última descarga).
    const prevKeys = await req(pack.index('by_laboratorio').getAllKeys(IDBKeyRange.only(laboratorioId)));
    for (const k of prevKeys) pack.delete(k);
    // El índice de otras salas no sobrescribe paquetes completos ya descargados.
    for (const a of indice) {
      const existing = await req(pack.get(a.codigo_institucional) as IDBRequest<OfflinePackAssetDTO | undefined>);
      if (!existing) pack.put(a);
    }
    for (const a of activos) pack.put(a);
    const meta: PackMeta = {
      laboratorio_id: laboratorioId,
      descargado_en: new Date().toISOString(),
      generado_en: generadoEn,
      total_activos: activos.length
    };
    tx.objectStore(STORE_META).put({ clave: packKey(laboratorioId), valor: meta } satisfies MetaRow<PackMeta>);
    await done(tx);
    return meta;
  }

  getPackMeta(laboratorioId: string): Promise<PackMeta | null> {
    return getMeta<PackMeta>(packKey(laboratorioId));
  }

  async findAsset(codigo: string): Promise<OfflinePackAssetDTO | null> {
    const db = await openDb();
    const store = db.transaction(STORE_PACK, 'readonly').objectStore(STORE_PACK);
    const byKey = (await req(store.get(codigo) as IDBRequest<OfflinePackAssetDTO | undefined>)) ??
      (await req(store.get(codigo.toUpperCase()) as IDBRequest<OfflinePackAssetDTO | undefined>));
    if (byKey) return byKey;
    const byToken = await req(store.index('by_token').get(codigo) as IDBRequest<OfflinePackAssetDTO | undefined>);
    return byToken ?? null;
  }

  async getOrCreateJornada(laboratorioId: string): Promise<JornadaMeta> {
    const existing = await getMeta<JornadaMeta>(jornadaKey(laboratorioId));
    if (existing) return existing;
    const db = await openDb();
    const jornada: JornadaMeta = { laboratorio_id: laboratorioId, jornada_id: newLocalId(), iniciada_en: new Date().toISOString() };
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put({ clave: jornadaKey(laboratorioId), valor: jornada } satisfies MetaRow<JornadaMeta>);
    await done(tx);
    return jornada;
  }

  async addScan(input: {
    codigo_escaneado: string;
    laboratorio_id: string;
    jornada_id: string;
    estado_local: EstadoLecturaLocal;
    asset: OfflinePackAssetDTO | null;
  }): Promise<AddScanResult> {
    const db = await openDb();
    const idempotency_key = `${input.jornada_id}:${input.codigo_escaneado}`;
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    const store = tx.objectStore(STORE_QUEUE);
    const existing = await req(store.index('by_idempotency').get(idempotency_key) as IDBRequest<ScanQueueRecord | undefined>);
    if (existing) {
      await done(tx);
      return { status: 'duplicate', record: existing };
    }
    const record: ScanQueueRecord = {
      id_local: newLocalId(),
      codigo_escaneado: input.codigo_escaneado,
      laboratorio_id: input.laboratorio_id,
      jornada_id: input.jornada_id,
      timestamp: new Date().toISOString(),
      estado_local: input.estado_local,
      sincronizado: false,
      idempotency_key,
      marca: input.asset?.marca ?? null,
      modelo: input.asset?.modelo ?? null,
      codigo_sala_bien: input.asset?.codigo_sala ?? null
    };
    // El índice único rechaza a nivel de base cualquier carrera (doble lectura simultánea).
    store.add(record);
    try {
      await done(tx);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'ConstraintError') {
        const again = await req(
          db.transaction(STORE_QUEUE, 'readonly').objectStore(STORE_QUEUE).index('by_idempotency').get(idempotency_key) as IDBRequest<ScanQueueRecord | undefined>
        );
        if (again) return { status: 'duplicate', record: again };
      }
      throw error;
    }
    return { status: 'inserted', record };
  }

  private async scansOf(laboratorioId: string): Promise<ScanQueueRecord[]> {
    const db = await openDb();
    return req(
      db.transaction(STORE_QUEUE, 'readonly').objectStore(STORE_QUEUE).index('by_laboratorio').getAll(IDBKeyRange.only(laboratorioId)) as IDBRequest<ScanQueueRecord[]>
    );
  }

  async listRecentScans(laboratorioId: string, limit: number): Promise<ScanQueueRecord[]> {
    const all = await this.scansOf(laboratorioId);
    return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, limit);
  }

  async listPending(laboratorioId: string): Promise<ScanQueueRecord[]> {
    const all = await this.scansOf(laboratorioId);
    return all.filter((s) => !s.sincronizado).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  async markSynced(idempotencyKeys: readonly string[]): Promise<number> {
    if (idempotencyKeys.length === 0) return 0;
    const db = await openDb();
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    const idx = tx.objectStore(STORE_QUEUE).index('by_idempotency');
    let n = 0;
    for (const key of idempotencyKeys) {
      const rec = await req(idx.get(key) as IDBRequest<ScanQueueRecord | undefined>);
      if (rec && !rec.sincronizado) {
        tx.objectStore(STORE_QUEUE).put({ ...rec, sincronizado: true });
        n++;
      }
    }
    await done(tx);
    return n;
  }

  async counters(laboratorioId: string, jornadaId: string): Promise<LabCounters> {
    const db = await openDb();
    const total = await req(db.transaction(STORE_PACK, 'readonly').objectStore(STORE_PACK).index('by_laboratorio').count(IDBKeyRange.only(laboratorioId)));
    const scans = await this.scansOf(laboratorioId);
    const jornada = scans.filter((s) => s.jornada_id === jornadaId);
    return {
      total,
      verificados: jornada.filter((s) => s.estado_local === 'VERIFICADO').length,
      pendientes: scans.filter((s) => !s.sincronizado).length,
      lecturas: jornada.length
    };
  }
}

/** Singleton de la capa local. */
export const offlineDb: OfflineDb = new IndexedDbOfflineStore();
