import { Inject, Injectable, Logger, OnModuleDestroy, ServiceUnavailableException } from '@nestjs/common';
import Redis from 'ioredis';
import type { DependencyStatus } from '@sgl-unsch/contracts';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env.schema';

const PING_TIMEOUT_MS = 2_000;

/**
 * Cliente Redis (sesiones, revocación, caché, idempotencia y bloqueo por intentos).
 * Conexión perezosa: la API arranca aunque Redis no esté disponible, y `/health/ready` lo informa.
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
      retryStrategy: (times) => (times <= 3 ? Math.min(times * 200, 1000) : null)
    });
    this.redis.on('error', (error: Error) => this.logger.debug(`Redis: ${error.message}`));
  }

  get isConfigured(): boolean {
    return this.redis !== null;
  }

  /** Cliente ioredis; lanza ServiceUnavailableException (503) si REDIS_URL no está configurada. */
  get client(): Redis {
    if (!this.redis) {
      throw new ServiceUnavailableException({
        code: 'REDIS_NOT_CONFIGURED',
        message: 'REDIS_URL no está configurada'
      });
    }
    return this.redis;
  }

  private async ensureConnected(): Promise<Redis> {
    const client = this.client;
    if (client.status === 'wait' || client.status === 'end') {
      await withTimeout(client.connect(), PING_TIMEOUT_MS);
    }
    return client;
  }

  async getJson<T>(key: string): Promise<T | null> {
    if (!this.redis) return null;
    try {
      const client = await this.ensureConnected();
      const raw = await client.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  async setJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    const client = await this.ensureConnected();
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  }

  async del(...keys: string[]): Promise<void> {
    if (!this.redis || keys.length === 0) return;
    const client = await this.ensureConnected();
    await client.del(...keys);
  }

  async sadd(key: string, ...members: string[]): Promise<void> {
    if (members.length === 0) return;
    const client = await this.ensureConnected();
    await client.sadd(key, ...members);
  }

  async smembers(key: string): Promise<string[]> {
    if (!this.redis) return [];
    const client = await this.ensureConnected();
    return client.smembers(key);
  }

  async srem(key: string, ...members: string[]): Promise<void> {
    if (!this.redis || members.length === 0) return;
    const client = await this.ensureConnected();
    await client.srem(key, ...members);
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    const client = await this.ensureConnected();
    const count = await client.incr(key);
    if (count === 1) {
      await client.expire(key, ttlSeconds);
    }
    return count;
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    if (!this.redis) return;
    const client = await this.ensureConnected();
    await client.expire(key, ttlSeconds);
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
