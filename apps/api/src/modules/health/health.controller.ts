import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { HealthCheckResult, LivenessResult } from '@sgl-unsch/contracts';
import { SkipTransform } from '../../common/interceptors/transform.interceptor';
import { Public } from '../../common/decorators/public.decorator';
import { HealthService } from './health.service';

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
  constructor(private readonly healthService: HealthService) {}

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
}
