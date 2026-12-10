import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole, type LoanKitDto } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { parseIfMatchVersion } from '../../../common/http/etag';
import { SupportService } from '../support.service';
import { DispatchKitLoanBodyDto, InspectSstDeviceBodyDto, ReturnKitLoanBodyDto, VerifyEppBodyDto } from './support.dtos';

@ApiTags('M3: Mesa de Ayuda y SST')
@Controller()
export class SstKitsController {
  constructor(private readonly supportService: SupportService) {}

  @Get('sst/hojas-seguridad')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Catálogo de hojas de seguridad MSDS (RF-080)' })
  listMsds() {
    return this.supportService.listMsds();
  }

  @Get('sst/verificaciones-epp')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Bitácora de verificaciones de EPP por práctica (RF-080)' })
  listEpp(@Query('laboratorioId') laboratorioId?: string) {
    return this.supportService.listEppVerifications(laboratorioId);
  }

  @Post('sst/verificaciones-epp')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Registrar verificación de EPP (RF-080)' })
  verifyEpp(@CurrentUser() actor: AuthenticatedSessionUser, @Body() dto: VerifyEppBodyDto) {
    return this.supportService.verifyEpp(actor, dto);
  }

  @Get('sst/dispositivos-emergencia')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Inventario de dispositivos de emergencia SST (RF-082)' })
  listDevices(@Query('laboratorioId') laboratorioId?: string) {
    return this.supportService.listEmergencyDevices(laboratorioId);
  }

  @Post('sst/inspecciones-dispositivos')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Registrar inspección periódica de dispositivo SST (RF-082)' })
  inspectDevice(@CurrentUser() actor: AuthenticatedSessionUser, @Body() dto: InspectSstDeviceBodyDto) {
    return this.supportService.inspectEmergencyDevice(actor, dto);
  }

  @Get('prestamos/kits')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Listado de préstamos de kits de instrumental (RF-084)' })
  listKits(@Query('laboratorioId') laboratorioId?: string): Promise<LoanKitDto[]> {
    return this.supportService.listKitLoans(laboratorioId);
  }

  @Post('prestamos/kits/despacho-checklist')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Despacho de kit de instrumental con checklist y firma táctil (RF-084)' })
  dispatchKit(@CurrentUser() actor: AuthenticatedSessionUser, @Body() dto: DispatchKitLoanBodyDto): Promise<LoanKitDto> {
    return this.supportService.dispatchKitLoan(actor, dto);
  }

  @Patch('prestamos/kits/:id/devolucion')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Devolución y cierre de préstamo de kit de instrumental (RF-084)' })
  returnKit(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: ReturnKitLoanBodyDto
  ) {
    const version = parseIfMatchVersion(ifMatch, true)!;
    return this.supportService.returnKitLoan(actor, id, version, dto);
  }
}
