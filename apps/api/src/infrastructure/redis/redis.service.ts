import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import type { DependencyStatus } from '@sgl-unsch/contracts';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env.schema';

const PING_TIMEOUT_MS = 2_000;

/**
 * Cliente Redis (caché, idempotencia y colas). Conexión perezosa: la API arranca aunque
 * Redis no esté disponible, y `/health/ready` lo informa.
 */
@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly redis: Redis | null;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    if (!config.REDIS_URL) {
      this.redis = null;
      return;
    }
    this.redis = new Redis(config.REDIS_URL, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      connectTimeout: PING_TIMEOUT_MS,
      retryStrategy: () => null
    });
    this.redis.on('error', (error: Error) => this.logger.debug(`Redis: ${error.message}`));
  }

  get isConfigured(): boolean {
    return this.redis !== null;
  }

  /** Cliente ioredis; lanza si REDIS_URL no está configurada. */
  get client(): Redis {
    if (!this.redis) throw new Error('REDIS_URL no está configurada');
    return this.redis;
  }

  async ping(): Promise<DependencyStatus> {
    if (!this.redis) return 'not_configured';
    try {
      if (this.redis.status === 'wait' || this.redis.status === 'end') {
        await withTimeout(this.redis.connect(), PING_TIMEOUT_MS);
      }
      await withTimeout(this.redis.ping(), PING_TIMEOUT_MS);
      return 'up';
    } catch (error) {
      this.logger.warn(`Redis no responde: ${(error as Error).message}`);
      this.redis.disconnect();
      return 'down';
    }
  }

  onModuleDestroy(): void {
    this.redis?.disconnect();
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`sin respuesta en ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
