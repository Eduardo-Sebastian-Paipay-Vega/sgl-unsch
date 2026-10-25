import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse } from '@nestjs/swagger';
import { HealthService } from './health.service';
import { HealthCheckResult } from '@sgl-unsch/contracts';

@ApiTags('Integridad y Salud del Sistema')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({
    summary: 'Verificación de Salud del Sistema (Health Check - RF-040)',
    description: 'Retorna el estado de liveness, readiness y servicios base del SGL-UNSCH'
  })
  @SwaggerResponse({
    status: 200,
    description: 'Sistema operando correctamente'
  })
  check(): HealthCheckResult {
    return this.healthService.check();
  }
}
