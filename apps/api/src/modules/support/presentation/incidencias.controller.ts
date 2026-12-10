import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { UserRole, type IncidentSummaryDto, type PaginatedResult } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { formatEtag, parseIfMatchVersion } from '../../../common/http/etag';
import { SupportService } from '../support.service';
import {
  AssignTechnicianBodyDto,
  CreateIncidentBodyDto,
  GuidedQrReportBodyDto,
  RecordDiagnosticBodyDto,
  TransitionIncidentBodyDto
} from './support.dtos';

@ApiTags('M3: Mesa de Ayuda y SST')
@Controller('incidencias')
export class IncidenciasController {
  constructor(private readonly supportService: SupportService) {}

  // Ruta estática antes de `:id`
  @Post('reporte-guiado')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Asistente guiado de reporte de fallas vía QR con sesión activa (RF-059, P-02)' })
  guidedQrReport(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() dto: GuidedQrReportBodyDto,
    @Headers('idempotency-key') idempotencyKey?: string
  ): Promise<IncidentSummaryDto> {
    return this.supportService.createIncident(actor, dto, { isGuidedQr: true, idempotencyKey });
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Bandeja de incidencias con filtros por estado, prioridad y laboratorio (RF-018, RF-030)' })
  list(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Query('laboratorioId') laboratorioId?: string,
    @Query('estado') estado?: string,
    @Query('prioridad') prioridad?: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number
  ): Promise<PaginatedResult<IncidentSummaryDto>> {
    return this.supportService.listIncidents(actor, { laboratorioId, estado, prioridad, page, pageSize });
  }

  @Post()
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Registro de incidencia con correlativo atómico y triaje (RF-018..022)' })
  create(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() dto: CreateIncidentBodyDto,
    @Headers('idempotency-key') idempotencyKey?: string
  ): Promise<IncidentSummaryDto> {
    return this.supportService.createIncident(actor, dto, { isGuidedQr: false, idempotencyKey });
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Detalle completo de incidencia, diagnósticos y mantenimientos (RF-018..030)' })
  async findOne(@Param('id', ParseUUIDPipe) id: string, @Res({ passthrough: true }) res: Response) {
    const detail = await this.supportService.getIncidentDetails(id);
    res.setHeader('ETag', formatEtag(detail.version));
    return detail;
  }

  @Patch(':id/asignacion')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Asignación o reasignación de técnico a incidencia (RF-023)' })
  async assign(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: AssignTechnicianBodyDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<IncidentSummaryDto> {
    const version = parseIfMatchVersion(ifMatch, true)!;
    const updated = await this.supportService.assignTechnician(actor, id, version, dto.tecnicoId);
    res.setHeader('ETag', formatEtag(updated.version));
    return updated;
  }

  @Patch(':id/diagnostico')
  @Roles(UserRole.TECNICO)
  @ApiOperation({ summary: 'Registro de diagnóstico técnico preliminar en 2 pasos (RF-024, DEC-01)' })
  async diagnostic(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: RecordDiagnosticBodyDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<IncidentSummaryDto> {
    const version = parseIfMatchVersion(ifMatch, true)!;
    const updated = await this.supportService.recordDiagnostic(actor, id, version, dto);
    res.setHeader('ETag', formatEtag(updated.version));
    return updated;
  }

  @Patch(':id/estado')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Transición en máquina de estados finita de incidencias (RF-030)' })
  async transition(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: TransitionIncidentBodyDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<IncidentSummaryDto> {
    const version = parseIfMatchVersion(ifMatch, true)!;
    const updated = await this.supportService.transitionState(actor, id, version, dto);
    res.setHeader('ETag', formatEtag(updated.version));
    return updated;
  }
}
