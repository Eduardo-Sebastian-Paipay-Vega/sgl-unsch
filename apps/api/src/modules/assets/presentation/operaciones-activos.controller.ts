import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { UserRole, type SupplyDto } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { MachineAuth } from '../../../common/decorators/machine-auth.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { AssetsService } from '../assets.service';
import { KardexMovementBodyDto, MefReconciliationBodyDto, TelemetryIngestBodyDto } from './assets.dtos';

@ApiTags('M2: Activos y Patrimonio')
@Controller()
export class OperacionesActivosController {
  constructor(private readonly assetsService: AssetsService) {}

  @Post('telemetria/ingesta')
  @MachineAuth()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Ingesta automática de telemetría por estación (RF-056)' })
  ingestTelemetry(
    @Req() req: Request & { machineScope?: { laboratorioId: string } },
    @Body() dto: TelemetryIngestBodyDto
  ) {
    return this.assetsService.ingestTelemetry(req.machineScope!.laboratorioId, dto);
  }

  @Get('laboratorios/:id/estaciones')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Estaciones de trabajo y estado de telemetría del laboratorio (RF-056)' })
  listStations(@Param('id', ParseUUIDPipe) id: string) {
    return this.assetsService.listStationsByLab(id);
  }

  @Get('estaciones/:id/telemetria')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Lecturas recientes de telemetría por estación/activo (RF-056)' })
  listTelemetry(@Param('id', ParseUUIDPipe) id: string) {
    return this.assetsService.listTelemetryByStation(id);
  }

  @Get('patrimonio/conciliaciones')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Listado de conciliaciones patrimoniales MEF (RF-069)' })
  listMef(@Query('laboratorioId') laboratorioId?: string) {
    return this.assetsService.listMefReconciliations(laboratorioId);
  }

  @Post('patrimonio/conciliacion-mef')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Ejecutar/suscribir conciliación patrimonial MEF (RF-069)' })
  runMef(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() dto: MefReconciliationBodyDto,
    @Headers('idempotency-key') idempotencyKey?: string
  ) {
    return this.assetsService.runMefReconciliation(actor, dto, idempotencyKey);
  }

  @Get('materiales/insumos')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Listado y saldos PEPS de consumibles e insumos (RF-078)' })
  listSupplies(@Query('laboratorioId') laboratorioId?: string): Promise<SupplyDto[]> {
    return this.assetsService.listSupplies(laboratorioId);
  }

  @Get('materiales/kardex')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Historial de movimientos de kardex por lote (RF-078)' })
  listKardex(@Query('laboratorioId') laboratorioId?: string) {
    return this.assetsService.listKardex(laboratorioId);
  }

  @Post('materiales/kardex/movimiento')
  @Roles(UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Registrar movimiento de kardex con control PEPS (RF-078)' })
  recordKardex(@CurrentUser() actor: AuthenticatedSessionUser, @Body() dto: KardexMovementBodyDto) {
    return this.assetsService.recordKardexMovement(actor, dto);
  }
}
