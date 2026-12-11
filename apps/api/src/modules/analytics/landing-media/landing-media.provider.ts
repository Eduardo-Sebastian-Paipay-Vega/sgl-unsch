import { join } from 'node:path';
import { ServiceUnavailableException, type Provider } from '@nestjs/common';
import { APP_CONFIG } from '../../../config/config.module';
import type { AppConfig } from '../../../config/env.schema';
import { R2StorageService } from '../../../infrastructure/storage/r2-storage.service';
import {
  LANDING_MEDIA_STORE,
  LocalDiskLandingMediaStore,
  SignedR2LandingMediaStore,
  type LandingMediaStore
} from './landing-media.store';

/** Producción sin edge-gateway configurado: falla de forma explícita en vez de escribir en el disco efímero. */
class UnconfiguredLandingMediaStore implements LandingMediaStore {
  private fail(): never {
    throw new ServiceUnavailableException({
      code: 'LANDING_MEDIA_STORE_NOT_CONFIGURED',
      message: 'El almacenamiento de imágenes (R2_PUBLIC_EDGE_URL) no está configurado'
    });
  }
  get(): Promise<Buffer | null> {
    return this.fail();
  }
  put(): Promise<void> {
    return this.fail();
  }
}

/**
 * R2 firmado si hay edge-gateway; en desarrollo, disco local (`LANDING_MEDIA_LOCAL_DIR` o `.data/landing-media`).
 */
export const landingMediaStoreProvider: Provider = {
  provide: LANDING_MEDIA_STORE,
  inject: [R2StorageService, APP_CONFIG],
  useFactory: (r2: R2StorageService, config: AppConfig): LandingMediaStore => {
    if (r2.isEdgeConfigured()) return new SignedR2LandingMediaStore(r2);
    if (config.NODE_ENV === 'production') return new UnconfiguredLandingMediaStore();
    return new LocalDiskLandingMediaStore(process.env.LANDING_MEDIA_LOCAL_DIR || join(process.cwd(), '.data', 'landing-media'));
  }
};
