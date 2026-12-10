import { BeforeApplicationShutdown, Inject, Injectable } from '@nestjs/common';
import type { HealthCheckResult, LivenessResult } from '@sgl-unsch/contracts';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env.schema';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { RedisService } from '../../infrastructure/redis/redis.service';

/**
 * Sondas de salud (RF-040, ADR-002).
 * - Liveness: el proceso responde; no consulta dependencias para que un fallo de la base
 *   no provoque reinicios en cadena.
 * - Readiness: PostgreSQL y Redis responden de verdad. Si alguno falla, no está
 *   configurado o la API se está apagando, no está lista. Excepción: con las sesiones en
 *   Cloudflare Durable Objects, Redis es solo caché opcional y `not_configured` no degrada.
 */
@Injectable()
export class HealthService implements BeforeApplicationShutdown {
  private readonly startTime = Date.now();
  private shuttingDown = false;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly database: DatabaseService,
    private readonly redis: RedisService
  ) {}

  beforeApplicationShutdown(): void {
    this.shuttingDown = true;
  }

  liveness(): LivenessResult {
    return { status: 'ok', timestamp: new Date().toISOString(), uptimeSeconds: this.uptime() };
  }

  async readiness(): Promise<HealthCheckResult> {
    const [database, redis] = await Promise.all([this.database.ping(), this.redis.ping()]);
    const status = this.shuttingDown
      ? 'shutting_down'
      : database === 'up' && (redis === 'up' || (redis === 'not_configured' && this.sessionsOnDurableObjects()))
        ? 'ok'
        : 'degraded';
    return {
      status,
      timestamp: new Date().toISOString(),
      uptimeSeconds: this.uptime(),
      version: this.config.APP_VERSION,
      services: { database, redis }
    };
  }

  private sessionsOnDurableObjects(): boolean {
    return Boolean(this.config.SESSION_DO_BASE_URL && this.config.EDGE_INTERNAL_SECRET);
  }

  private uptime(): number {
    return Math.floor((Date.now() - this.startTime) / 1000);
  }
}
