import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SupportService } from './support.service';
import {
  IncidentSummaryDto,
  CreateIncidentDto,
  RecordDiagnosticDto,
  CorrectiveMaintenanceDto,
  LoanKitDto
} from '@sgl-unsch/contracts';

@ApiTags('M3: Mesa de Ayuda y SST')
@Controller('incidents')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get()
  @ApiOperation({
    summary: 'Listado de Incidencias (RF-025)',
    description: 'Consulta de tickets ordenados por prioridad y SLA'
  })
  async list(): Promise<IncidentSummaryDto[]> {
    return this.supportService.listIncidents();
  }

  @Post()
  @ApiOperation({
    summary: 'Registro de Incidencia (RF-018)',
    description: 'Reporte de avería o anomalía en activo de laboratorio'
  })
  async create(@Body() dto: CreateIncidentDto): Promise<IncidentSummaryDto> {
    return this.supportService.createIncident(dto);
  }

  @Post('diagnostics')
  @ApiOperation({
    summary: 'Registro de Diagnóstico Técnico (RF-020)',
    description: 'Evaluación técnica inicial del equipo por técnico OTIC'
  })
  async recordDiagnostic(@Body() dto: RecordDiagnosticDto): Promise<{ success: boolean }> {
    await this.supportService.recordDiagnostic(dto);
    return { success: true };
  }

  @Post('maintenance/corrective')
  @ApiOperation({
    summary: 'Mantenimiento Correctivo (RF-021)',
    description: 'Cierre técnico con validación estricta de resultado exitoso/fallido'
  })
  async recordMaintenance(@Body() dto: CorrectiveMaintenanceDto): Promise<{ success: boolean }> {
    await this.supportService.recordCorrectiveMaintenance(dto);
    return { success: true };
  }

  @Post('loans/kits')
  @ApiOperation({
    summary: 'Préstamo de Kits con Firma Táctil (RF-029)',
    description: 'Entrega de kit instrumental a alumno con firma digital y foto'
  })
  async registerLoan(@Body() dto: Partial<LoanKitDto>): Promise<{ loanId: string }> {
    return this.supportService.registerKitLoan(dto);
  }
}
