import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@sgl-unsch/contracts';
import {
  CurrentUser,
  type AuthenticatedSessionUser
} from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { AnalyticsService } from '../analytics.service';
import {
  CreateDossierBodyDto,
  DashboardResumenQueryDto,
  DossiersQueryDto,
  UpdateLabLayoutDto
} from './analytics.dtos';

@ApiTags('Analytics & Quality (M4)')
@ApiBearerAuth()
@ApiCookieAuth('sgl_session')
@Controller()
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard/resumen')
  @Roles(
    UserRole.ADMIN,
    UserRole.RESPONSABLE_FACULTAD,
    UserRole.RESPONSABLE_LAB,
    UserRole.TECNICO
  )
  @ApiOperation({ summary: 'Resumen ejecutivo de KPIs operativos (RF-033)' })
  getDashboardSummary(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Query() query: DashboardResumenQueryDto
  ) {
    return this.analyticsService.getDashboardSummary(user, query);
  }

  @Get('activos/:id/historial')
  @Roles(
    UserRole.ADMIN,
    UserRole.RESPONSABLE_FACULTAD,
    UserRole.RESPONSABLE_LAB,
    UserRole.TECNICO
  )
  @ApiOperation({ summary: 'Línea de tiempo de eventos de dominio del activo (RF-031)' })
  getAssetTimeline(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string
  ) {
    return this.analyticsService.getAssetTimeline(user, id);
  }

  @Get('laboratorios/:id/layout')
  @Roles(
    UserRole.ADMIN,
    UserRole.RESPONSABLE_FACULTAD,
    UserRole.RESPONSABLE_LAB,
    UserRole.TECNICO
  )
  @ApiOperation({ summary: 'Obtener mapa 2D de puestos de trabajo del laboratorio (RF-058)' })
  getLabLayout(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string
  ) {
    return this.analyticsService.getLabLayout(user, id);
  }

  @Put('laboratorios/:id/layout')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Actualizar coordenadas 2D de puestos de trabajo (RF-058)' })
  updateLabLayout(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLabLayoutDto
  ) {
    return this.analyticsService.updateLabLayout(user, id, dto);
  }

  @Get('calidad/acreditacion/dossiers')
  // PD-R04: alineado a la matriz rol × operación (A, F, L, T).
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Listar dossiers de acreditación SUNEDU/ICACIT (RF-087)' })
  listDossiers(@Query() query: DossiersQueryDto) {
    return this.analyticsService.listDossiers(query);
  }

  @Post('calidad/acreditacion/dossier')
  // PD-R04: alineado a la matriz rol × operación (A, F, L, T).
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Generar dossier inmutable SUNEDU/ICACIT con hash SHA-256 (RF-087)' })
  generateDossier(
    @CurrentUser() user: AuthenticatedSessionUser,
    @Body() dto: CreateDossierBodyDto,
    @Headers('idempotency-key') idempotencyKey?: string
  ) {
    return this.analyticsService.generateDossier(user, dto, idempotencyKey);
  }
}
