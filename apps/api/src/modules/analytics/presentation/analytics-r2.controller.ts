import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { UserRole } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { MachineAuth } from '../../../common/decorators/machine-auth.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { AnalyticsR2Service } from '../analytics-r2.service';

@ApiTags('M4: Analítica, Calidad e IoT (Release 2/3)')
@Controller()
export class AnalyticsR2Controller {
  constructor(private readonly r2: AnalyticsR2Service) {}

  @Get('analitica/fallas-recurrentes')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Detectar fallas recurrentes por activo (RF-032)' })
  getRecurrentFailures(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.getRecurrentFailures((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Get('reportes/:tipo')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Generar reporte estructurado (RF-034)' })
  generateReport(@CurrentUser() actor: AuthenticatedSessionUser, @Param('tipo') tipo: string) {
    return this.r2.generateReport((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), tipo);
  }

  @Get('exportacion/:recurso')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Exportación tabular CSV (RF-035)' })
  exportTabular(@CurrentUser() actor: AuthenticatedSessionUser, @Param('recurso') recurso: string) {
    return this.r2.exportTabular((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), recurso);
  }

  @Get('auditoria/consistencia')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Consultar auditorías de consistencia operacional (RF-052)' })
  listConsistencyAudits(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listConsistencyAudits((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('auditoria/consistencia/ejecutar')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Ejecutar auditoría de consistencia en solo lectura (RF-052)' })
  runConsistencyAudit(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.runConsistencyAudit(actor);
  }

  @Get('analitica/tco/:id')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Calcular Costo Total de Propiedad (TCO) del activo (RF-070)' })
  getAssetTco(@CurrentUser() actor: AuthenticatedSessionUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.r2.getAssetTco((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), id);
  }

  @Post('analitica/riesgos/evaluar-impacto')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Evaluar matriz de riesgos e impacto académico (RF-071)' })
  evaluateRiskImpact(@CurrentUser() actor: AuthenticatedSessionUser, @Body() body: { laboratorioId?: string }) {
    return this.r2.evaluateRiskImpact((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), body);
  }

  @Post('telemetria/analizar-anomalias')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Analizar anomalías explicables en telemetría (RF-072)' })
  analyzeAnomalies(@CurrentUser() actor: AuthenticatedSessionUser, @Body() body: { laboratorioId?: string }) {
    return this.r2.analyzeTelemetryAnomalies((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), body);
  }

  @Post('calidad/encuestas-post-practica')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Registrar encuesta de calidad post-práctica (RF-088)' })
  submitSurvey(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() body: { sesionId?: string; laboratorioId: string; calificacionOrden: number; calificacionEquipos: number; comentario?: string }
  ) {
    return this.r2.submitPostPracticeSurvey(actor, body);
  }

  @Get('iot/telemetria-ambiental/alertas')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Listar alertas de sensores IoT ambientales (RF-089)' })
  listIotAlerts(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listIotAlerts((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Get('iot/telemetria-ambiental/lecturas/:labId')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Consultar lecturas IoT ambientales por laboratorio (RF-089)' })
  listIotReadings(@CurrentUser() actor: AuthenticatedSessionUser, @Param('labId', ParseUUIDPipe) labId: string) {
    return this.r2.listIotReadings((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), labId);
  }

  @Post('iot/telemetria-ambiental/ingesta')
  @MachineAuth()
  @ApiOperation({ summary: 'Ingesta IoT ambiental autenticada por token de máquina (RF-089)' })
  ingestIot(
    @Req() req: Request & { machineScope?: { tenantId?: string } },
    @Body()
    body: {
      tenantId?: string;
      laboratorioId: string;
      sensorCodigo: string;
      temperaturaC?: number;
      humedadRelativa?: number;
      co2Ppm?: number;
    }
  ) {
    return this.r2.ingestIotReading({
      ...body,
      tenantId: body.tenantId ?? req.machineScope?.tenantId
    });
  }
}
