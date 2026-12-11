import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { ServiceUnavailableException } from '@nestjs/common';
import type { R2StorageService } from '../../../infrastructure/storage/r2-storage.service';

/** Prefijo en R2 de todo lo que el landing publica (lo sirve el edge-gateway sin sesión). */
export const LANDING_MEDIA_R2_PREFIX = 'public/landing';
export const LANDING_MEDIA_MANIFEST_KEY = `${LANDING_MEDIA_R2_PREFIX}/manifest.json`;

export const LANDING_MEDIA_STORE = Symbol('LANDING_MEDIA_STORE');

/** Almacén de objetos del landing: R2 (vía edge-gateway firmado) o disco local en desarrollo. */
export interface LandingMediaStore {
  get(key: string): Promise<Buffer | null>;
  put(key: string, body: Buffer, contentType: string): Promise<void>;
}

const STORE_TIMEOUT_MS = 15_000;

/**
 * R2 a través de la ruta firmada HMAC del edge-gateway (`/api/v1/storage/r2/*`): el Container no tiene
 * binding de R2, así que firma la petición con `R2_SIGNING_SECRET` y el gateway la verifica.
 */
export class SignedR2LandingMediaStore implements LandingMediaStore {
  constructor(
    private readonly r2: R2StorageService,
    private readonly fetchImpl: typeof fetch = fetch
  ) {}

  async get(key: string): Promise<Buffer | null> {
    const res = await this.fetchImpl(this.r2.createInternalSignedUrl('GET', key), {
      signal: AbortSignal.timeout(STORE_TIMEOUT_MS)
    });
    if (res.status === 404) return null;
    if (!res.ok) {
      throw new ServiceUnavailableException({ code: 'LANDING_MEDIA_STORE_UNAVAILABLE', message: `R2 respondió ${res.status}` });
    }
    return Buffer.from(await res.arrayBuffer());
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    const res = await this.fetchImpl(this.r2.createInternalSignedUrl('PUT', key, contentType, body.byteLength), {
      method: 'PUT',
      headers: { 'Content-Type': contentType, 'Content-Length': String(body.byteLength) },
      body: new Uint8Array(body),
      signal: AbortSignal.timeout(STORE_TIMEOUT_MS)
    });
    if (!res.ok) {
      throw new ServiceUnavailableException({ code: 'LANDING_MEDIA_STORE_UNAVAILABLE', message: `R2 respondió ${res.status}` });
    }
  }
}

/** Disco local para desarrollo sin edge-gateway (la API sirve los objetos por la misma ruta pública). */
export class LocalDiskLandingMediaStore implements LandingMediaStore {
  private readonly root: string;

  constructor(root: string) {
    this.root = resolve(root);
  }

  private pathFor(key: string): string {
    const full = resolve(join(this.root, key));
    if (!full.startsWith(this.root + sep)) throw new Error('Clave fuera del almacén');
    return full;
  }

  async get(key: string): Promise<Buffer | null> {
    try {
      return await readFile(this.pathFor(key));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw err;
    }
  }

  async put(key: string, body: Buffer): Promise<void> {
    const path = this.pathFor(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);
  }
}
