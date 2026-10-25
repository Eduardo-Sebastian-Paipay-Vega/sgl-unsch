import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import {
  ExecutiveDashboardMetricsDto,
  ReliabilityMetricsDto,
  TcoSummaryDto,
  IcacitEvidenceReportDto
} from '@sgl-unsch/contracts';

@ApiTags('M4: Analítica y Calidad')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard')
  @ApiOperation({
    summary: 'Dashboard Ejecutivo (RF-033)',
    description: 'Indicadores macro de laboratorios para Decanatura y OTIC'
  })
  async getDashboard(): Promise<ExecutiveDashboardMetricsDto> {
    return this.analyticsService.getDashboardMetrics();
  }

  @Get('reliability')
  @ApiOperation({
    summary: 'Métricas de Confiabilidad MTBF/MTTR (RF-034)',
    description: 'Tiempo medio entre fallas y tiempo medio de reparación por laboratorio'
  })
  async getReliability(@Query('labId') labId?: string): Promise<ReliabilityMetricsDto[]> {
    return this.analyticsService.getReliabilityMetrics(labId);
  }

  @Get('tco/:labId')
  @ApiOperation({
    summary: 'Costo Total de Propiedad TCO (RF-035)',
    description: 'Cálculo de inversión, mantenimiento acumulado y reposición de activos'
  })
  async getTco(@Param('labId') labId: string): Promise<TcoSummaryDto> {
    return this.analyticsService.getTcoReport(labId);
  }

  @Get('icacit-dossier')
  @ApiOperation({
    summary: 'Dossier de Acreditación ICACIT/SUNEDU (RF-036)',
    description: 'Reporte de cumplimiento de horas y disponibilidad de equipamiento'
  })
  async getIcacitReport(
    @Query('escuelaId') escuelaId: string,
    @Query('semestre') semestre: string
  ): Promise<IcacitEvidenceReportDto> {
    return this.analyticsService.generateIcacitReport({ escuelaId, semestre });
  }
}
