import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { AcademicR2Service } from '../academic-r2.service';

@ApiTags('M6: Gestión Académica e Investigación (Release 2/3)')
@Controller()
export class AcademicR2Controller {
  constructor(private readonly r2: AcademicR2Service) {}

  @Get('academico/reservas')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Listar reservas de laboratorios y equipos (RF-062)' })
  listReservations(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listReservations((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('academico/reservas')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Crear reserva de laboratorio o equipo (RF-062)' })
  createReservation(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body()
    body: {
      laboratorioId: string;
      puestoId?: string;
      tipoReserva: 'DOCENCIA' | 'INVESTIGACION' | 'OPEN_LAB';
      fechaInicio: string;
      fechaFin: string;
      motivo: string;
    }
  ) {
    return this.r2.createReservation(actor, body);
  }

  @Get('academico/sesiones/:id/preparacion')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Consultar disponibilidad previa a práctica académica (RF-063)' })
  getReadiness(@CurrentUser() actor: AuthenticatedSessionUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.r2.getSessionReadiness((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), id);
  }

  @Post('academico/sesiones/:id/auditar-preparacion')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Auditar disponibilidad previa de sesión (RF-063)' })
  auditReadiness(@CurrentUser() actor: AuthenticatedSessionUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.r2.auditSessionReadiness(actor, id);
  }

  @Post('academico/contingencias/buscar-alternativas')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Buscar laboratorios alternativos ante indisponibilidad crítica (RF-076)' })
  findAlternatives(@CurrentUser() actor: AuthenticatedSessionUser, @Body() body: { laboratorioId?: string; capacidadMinima?: number }) {
    return this.r2.findAlternativeLabs((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), body);
  }

  @Get('investigacion/corridas-experimentales')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Listar bitácora de corridas experimentales (RF-085)' })
  listRuns(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listExperimentalRuns((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('investigacion/corridas-experimentales')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Registrar corrida experimental de alta gama (RF-085)' })
  createRun(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body()
    body: {
      laboratorioId: string;
      activoId: string;
      investigadorNombre: string;
      proyectoCodigo: string;
      parametrosCorrida?: Record<string, unknown>;
      duracionMinutos: number;
    }
  ) {
    return this.r2.createExperimentalRun(actor, body);
  }

  @Get('estudiantes/open-lab/disponibilidad')
  @Roles(UserRole.ESTUDIANTE, UserRole.DOCENTE, UserRole.ADMIN)
  @ApiOperation({ summary: 'Consultar puestos disponibles para Open Lab (RF-083)' })
  openLabAvailability(@CurrentUser() actor: AuthenticatedSessionUser, @Query('laboratorioId') laboratorioId?: string) {
    return this.r2.getOpenLabAvailability((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), laboratorioId);
  }

  @Post('estudiantes/open-lab/reservar')
  @Roles(UserRole.ESTUDIANTE, UserRole.DOCENTE, UserRole.ADMIN)
  @ApiOperation({ summary: 'Reservar turno libre en Open Lab (RF-083)' })
  reserveOpenLab(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() body: { laboratorioId: string; puestoId?: string; fechaInicio: string; fechaFin: string; motivo?: string }
  ) {
    return this.r2.reserveOpenLab(actor, body);
  }
}
