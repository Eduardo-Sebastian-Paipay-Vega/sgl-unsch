import { timingSafeEqual } from 'node:crypto';
import { Controller, Get, Headers, HttpStatus, Inject, NotFoundException, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { HealthCheckResult, LivenessResult } from '@sgl-unsch/contracts';
import { SkipTransform } from '../../common/interceptors/transform.interceptor';
import { Public } from '../../common/decorators/public.decorator';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/env.schema';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { HealthService } from './health.service';
import { OperationalMetricsService, type OperationalMetricsSnapshot } from './operational-metrics.service';

function tokenMatches(expected: string, received: string | undefined): boolean {
  if (!received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * `/health/live` y `/health/ready` quedan fuera del prefijo de la API (ver app.setup.ts)
 * para que las sondas del orquestador no dependan de su versión. `/api/v1/health` se
 * mantiene como resumen para el panel de RF-040.
 */
@ApiTags('Integridad y Salud del Sistema')
@Public()
@SkipThrottle()
@SkipTransform()
@Controller('health')
export class HealthController {
  constructor(
    private readonly healthService: HealthService,
    private readonly metrics: OperationalMetricsService,
    private readonly database: DatabaseService,
    @Inject(APP_CONFIG) private readonly config: AppConfig
  ) {}

  @Get('live')
  @ApiOperation({ summary: 'Liveness: el proceso responde (RF-040)' })
  @ApiResponse({ status: 200, description: 'Proceso vivo' })
  live(): LivenessResult {
    return this.healthService.liveness();
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness: PostgreSQL y Redis responden (RF-040)' })
  @ApiResponse({ status: 200, description: 'Lista para atender' })
  @ApiResponse({ status: 503, description: 'Alguna dependencia no responde, no está configurada o la API se apaga' })
  async ready(@Res({ passthrough: true }) res: Response): Promise<HealthCheckResult> {
    const result = await this.healthService.readiness();
    if (result.status !== 'ok') res.status(HttpStatus.SERVICE_UNAVAILABLE);
    return result;
  }

  @Get()
  @ApiOperation({ summary: 'Resumen de salud del sistema (RF-040)' })
  @ApiResponse({ status: 200, description: 'Estado de la API y de sus dependencias' })
  summary(): Promise<HealthCheckResult> {
    return this.healthService.readiness();
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Métricas operativas agregadas para T-04/T-05 (requiere X-Metrics-Token)' })
  @ApiResponse({ status: 200, description: 'Latencia p50/p95, memoria y conexiones del pool' })
  @ApiResponse({ status: 404, description: 'Sin METRICS_TOKEN configurado o token incorrecto' })
  operationalMetrics(@Headers('x-metrics-token') token?: string): OperationalMetricsSnapshot {
    // 404 en ambos casos: no revela si el endpoint existe a quien no tiene el token.
    if (!this.config.METRICS_TOKEN || !tokenMatches(this.config.METRICS_TOKEN, token)) throw new NotFoundException();
    return this.metrics.snapshot(this.database.poolStats());
  }
}
