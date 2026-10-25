import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AcademicService } from './academic.service';
import {
  WorkstationDto,
  LabReadinessResultDto,
  SeatAllocationDto,
  LabAttendanceRecordDto
} from '@sgl-unsch/contracts';

@ApiTags('M6: Prácticas Académicas UNSCH')
@Controller('academic')
export class AcademicController {
  constructor(private readonly academicService: AcademicService) {}

  @Get('labs/:labId/seats')
  @ApiOperation({
    summary: 'Puestos de Trabajo de Laboratorio (RF-058)',
    description: 'Retorna puestos y coordenadas para renderizar el layout 2D'
  })
  async listSeats(@Param('labId') labId: string): Promise<WorkstationDto[]> {
    return this.academicService.listWorkstations(labId);
  }

  @Get('readiness/:sessionId')
  @ApiOperation({
    summary: 'Disponibilidad Previa de Laboratorio (Lab Readiness - RF-062)',
    description: 'Calcula porcentaje de operatividad de equipos y software antes de la práctica'
  })
  async checkReadiness(@Param('sessionId') sessionId: string): Promise<LabReadinessResultDto> {
    return this.academicService.checkLabReadiness(sessionId);
  }

  @Post('seats/assign')
  @ApiOperation({
    summary: 'Asignación de Puesto a Estudiante (RF-054)',
    description: 'Asigna a un alumno matriculado un puesto de trabajo específico'
  })
  async assignSeat(@Body() dto: SeatAllocationDto): Promise<{ success: boolean }> {
    return this.academicService.assignSeat(dto);
  }

  @Post('attendance')
  @ApiOperation({
    summary: 'Bitácora y Control de Asistencia (RF-055)',
    description: 'Registra presencia del alumno y conformidad de EPP en sala'
  })
  async registerAttendance(@Body() dto: LabAttendanceRecordDto): Promise<{ success: boolean }> {
    return this.academicService.registerAttendance(dto);
  }
}
