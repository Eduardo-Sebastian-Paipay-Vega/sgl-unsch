import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { AnalyticsService } from '../analytics.service';

@ApiTags('Public Portal (M4)')
@Public()
@Controller('public')
export class PublicPortalController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('estadisticas')
  @ApiOperation({ summary: 'Estadísticas públicas agregadas sin PII' })
  getPublicStats() {
    return this.analyticsService.getPublicStats();
  }

  @Get('laboratorios')
  @ApiOperation({ summary: 'Catálogo público de laboratorios sin PII' })
  getPublicLaboratories() {
    return this.analyticsService.getPublicLaboratories();
  }
}
