import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole, type PreventiveOrderDto } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { parseIfMatchVersion } from '../../../common/http/etag';
import { SupportService } from '../support.service';
import { CorrectiveMaintenanceBodyDto, ExecutePreventiveBodyDto, SchedulePreventiveBodyDto } from './support.dtos';

@ApiTags('M3: Mesa de Ayuda y SST')
@Controller('mantenimientos')
export class MantenimientosController {
  constructor(private readonly supportService: SupportService) {}

  @Post()
  @Roles(UserRole.TECNICO)
  @ApiOperation({ summary: 'Registro de mantenimiento correctivo (RF-025, INV-ACT-03/04)' })
  recordCorrective(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() dto: CorrectiveMaintenanceBodyDto,
    @Headers('idempotency-key') idempotencyKey?: string
  ) {
    return this.supportService.recordCorrectiveMaintenance(actor, dto, idempotencyKey);
  }

  @Get('preventivos')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Calendario y órdenes de mantenimiento preventivo (RF-026, RF-050)' })
  listPreventive(@Query('laboratorioId') laboratorioId?: string): Promise<PreventiveOrderDto[]> {
    return this.supportService.listPreventiveOrders(laboratorioId);
  }

  @Post('programacion')
  @Roles(UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Programación de mantenimiento preventivo (RF-026)' })
  schedulePreventive(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() dto: SchedulePreventiveBodyDto
  ): Promise<PreventiveOrderDto> {
    return this.supportService.schedulePreventive(actor, dto);
  }

  @Post('preventivos/:id/iniciar')
  @Roles(UserRole.ADMIN, UserRole.TECNICO)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar mantenimiento preventivo pasando activo a EN_MANTENIMIENTO (RF-050, P-05)' })
  startPreventive(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined
  ) {
    const version = parseIfMatchVersion(ifMatch, true)!;
    return this.supportService.startPreventive(actor, id, version);
  }

  @Post('preventivos/:id/ejecutar')
  @Roles(UserRole.ADMIN, UserRole.TECNICO)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ejecutar y cerrar mantenimiento preventivo con checklist (RF-050)' })
  executePreventive(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: ExecutePreventiveBodyDto
  ) {
    const version = parseIfMatchVersion(ifMatch, true)!;
    return this.supportService.executePreventive(actor, id, version, dto);
  }
}
