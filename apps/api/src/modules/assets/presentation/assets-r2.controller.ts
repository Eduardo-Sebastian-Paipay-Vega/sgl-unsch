import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@sgl-unsch/contracts';
import type { Request } from 'express';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { AssetsR2Service } from '../assets-r2.service';

@ApiTags('M2: Activos y Patrimonio (Release 2/3)')
@Controller()
export class AssetsR2Controller {
  constructor(private readonly r2: AssetsR2Service) {}

  private meta(req: Request) {
    return { ip: req.ip, userAgent: req.header('user-agent'), correlationId: req.header('x-correlation-id') };
  }

  @Get('catalogos/marcas')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Catálogo maestro de marcas (RF-046)' })
  listBrands(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listBrands((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Get('catalogos/modelos')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Catálogo maestro de modelos (RF-046)' })
  listModels(@CurrentUser() actor: AuthenticatedSessionUser, @Query('marcaId') marcaId?: string) {
    return this.r2.listModels((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), marcaId);
  }

  @Get('traslados')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Listar traslados de activos (RF-042)' })
  listTransfers(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listTransfers((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Get('traslados/:id/papeleta')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Obtener papeleta de traslado (RF-042)' })
  getTransferSlip(@CurrentUser() actor: AuthenticatedSessionUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.r2.getTransferSlip((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), id);
  }

  @Post('activos/traslados/solicitar')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.ADMIN)
  @ApiOperation({ summary: 'Solicitar traslado de activo (RF-042)' })
  requestTransfer(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() body: { activoId: string; laboratorioDestinoId: string; motivo: string },
    @Req() req: Request
  ) {
    return this.r2.requestTransfer(actor, body, this.meta(req));
  }

  @Patch('activos/traslados/:id/aprobar')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Aprobar traslado inter-facultad (RF-042)' })
  approveTransfer(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { documentoAprobacion?: string },
    @Req() req: Request
  ) {
    return this.r2.approveTransfer(actor, id, body, this.meta(req));
  }

  @Patch('activos/traslados/:id/recibir')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.ADMIN)
  @ApiOperation({ summary: 'Confirmar recepción de traslado (RF-042)' })
  receiveTransfer(@CurrentUser() actor: AuthenticatedSessionUser, @Param('id', ParseUUIDPipe) id: string, @Req() req: Request) {
    return this.r2.receiveTransfer(actor, id, this.meta(req));
  }

  @Patch('activos/traslados/:id/cancelar')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.ADMIN)
  @ApiOperation({ summary: 'Cancelar traslado pendiente (RF-042)' })
  cancelTransfer(@CurrentUser() actor: AuthenticatedSessionUser, @Param('id', ParseUUIDPipe) id: string, @Req() req: Request) {
    return this.r2.cancelTransfer(actor, id, this.meta(req));
  }

  @Get('bajas')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Listar expedientes de baja patrimonial (RF-043)' })
  listDecommissions(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listDecommissions((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('activos/:id/baja/solicitar')
  @Roles(UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Etapa 1: Solicitar baja patrimonial (RF-043)' })
  requestDecommission(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { motivoSolicitud: string },
    @Req() req: Request
  ) {
    return this.r2.requestDecommission(actor, id, body, this.meta(req));
  }

  @Post('activos/:id/baja/dictamen')
  @Roles(UserRole.TECNICO)
  @ApiOperation({ summary: 'Etapa 2: Registrar dictamen técnico de baja (RF-043)' })
  recordOpinion(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { resultado: 'IRREPARABLE' | 'OBSOLETO' | 'REPARABLE'; observacion?: string },
    @Req() req: Request
  ) {
    return this.r2.recordDecommissionOpinion(actor, id, body, this.meta(req));
  }

  @Post('activos/:id/baja/autorizar')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Etapa 3: Autorizar resolución de baja (RF-043)' })
  authorizeDecommission(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { resolucionNumero: string; aprobar: boolean },
    @Req() req: Request
  ) {
    return this.r2.authorizeDecommission(actor, id, body, this.meta(req));
  }

  @Get('prestamos')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Listar préstamos temporales de equipamiento (RF-048)' })
  listLoans(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listLoans((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('prestamos')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.ADMIN)
  @ApiOperation({ summary: 'Registrar préstamo temporal de activo (RF-048)' })
  createLoan(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() body: { activoId: string; laboratorioId: string; solicitanteNombre: string; solicitanteDocumento: string; fechaDevolucionEstimada: string },
    @Req() req: Request
  ) {
    return this.r2.createLoan(actor, body, this.meta(req));
  }

  @Patch('prestamos/:id/devolucion')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.ADMIN)
  @ApiOperation({ summary: 'Registrar devolución de préstamo (RF-048)' })
  returnLoan(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { observaciones?: string },
    @Req() req: Request
  ) {
    return this.r2.returnLoan(actor, id, body, this.meta(req));
  }

  @Get('activos/:id/componentes')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Listar componentes internos del activo (RF-057)' })
  listComponents(@CurrentUser() actor: AuthenticatedSessionUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.r2.listComponents((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), id);
  }

  @Post('activos/:id/componentes')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Registrar componente interno/periférico (RF-057)' })
  addComponent(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { tipoComponente: string; marca: string; modelo: string; numeroSerie?: string; capacidad?: string }
  ) {
    return this.r2.addComponent(actor, id, body);
  }

  @Get('activos/:id/pasaporte-digital')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Pasaporte digital multidimensional del activo (RF-064)' })
  getDigitalPassport(@CurrentUser() actor: AuthenticatedSessionUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.r2.getDigitalPassport((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), id);
  }

  @Post('laboratorios/:id/estaciones')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.ADMIN)
  @ApiOperation({ summary: 'Crear estación de trabajo lógica en laboratorio (RF-053)' })
  createStation(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { codigoPuesto: string; etiqueta?: string; coordenadaX2d?: number; coordenadaY2d?: number }
  ) {
    return this.r2.createStation(actor, id, body);
  }

  @Patch('estaciones/:id/componentes')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.ADMIN)
  @ApiOperation({ summary: 'Agrupar activos en estación de trabajo (RF-053)' })
  updateStationComponents(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { activosIds: string[] }
  ) {
    return this.r2.updateStationComponents(actor, id, body);
  }

  @Get('garantias')
  @Roles(UserRole.ADMIN, UserRole.TECNICO)
  @ApiOperation({ summary: 'Listar garantías y contratos (RF-066)' })
  listWarranties(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listWarranties((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('activos/:id/garantias')
  @Roles(UserRole.ADMIN, UserRole.TECNICO)
  @ApiOperation({ summary: 'Registrar garantía o contrato de mantenimiento (RF-066)' })
  addWarranty(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { proveedor: string; numeroContrato: string; fechaInicio: string; fechaFin: string; cobertura: string }
  ) {
    return this.r2.addWarranty(actor, id, body);
  }

  @Get('software/licencias')
  @Roles(UserRole.ADMIN, UserRole.TECNICO)
  @ApiOperation({ summary: 'Listar licencias de software (RF-067)' })
  listLicenses(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listLicenses((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('software/licencias/:id/asignar')
  @Roles(UserRole.ADMIN, UserRole.TECNICO)
  @ApiOperation({ summary: 'Asignar licencia de software a activo (RF-067)' })
  assignLicense(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { activoId: string }
  ) {
    return this.r2.assignLicense(actor, id, body);
  }

  @Get('inventario/jornadas')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Listar jornadas de conteo físico (RF-049)' })
  listInventorySessions(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listInventorySessions((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('inventario/jornadas')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.ADMIN)
  @ApiOperation({ summary: 'Abrir jornada de conteo físico (RF-049)' })
  createInventorySession(@CurrentUser() actor: AuthenticatedSessionUser, @Body() body: { laboratorioId: string; titulo: string }) {
    return this.r2.createInventorySession(actor, body);
  }

  @Post('inventario/jornadas/:id/escanear')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.ADMIN)
  @ApiOperation({ summary: 'Registrar escaneo físico en jornada (RF-049)' })
  scanAsset(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { activoId: string; estadoHallazgo: string; observacion?: string }
  ) {
    return this.r2.scanInventoryAsset(actor, id, body);
  }

  @Get('inventario/paquete-offline/:labId')
  @Roles(UserRole.TECNICO, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Descargar paquete offline de laboratorio (RF-065)' })
  getOfflinePackage(@CurrentUser() actor: AuthenticatedSessionUser, @Param('labId', ParseUUIDPipe) labId: string) {
    return this.r2.getOfflinePackage((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), labId);
  }

  @Post('inventario/sincronizar-lote-offline')
  @Roles(UserRole.TECNICO, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Sincronizar lote de escaneos offline (RF-065)' })
  syncOfflineBatch(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body()
    body: {
      jornadaId?: string;
      jornada_id?: string;
      escaneos?: Array<{ activoId: string; estadoHallazgo: string; observacion?: string }>;
      lecturas?: Array<{
        activo_id?: string;
        codigo_escaneado: string;
        estado_local?: string;
        observacion?: string;
        idempotency_key: string;
      }>;
    }
  ) {
    return this.r2.syncOfflineBatch(actor, body);
  }

  @Get('topologia/dependencias')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Listar dependencias topológicas entre activos (RF-074)' })
  listTopology(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listTopology((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('topologia/dependencias')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Registrar dependencia topológica (RF-074)' })
  addTopology(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() body: { activoOrigenId: string; activoDestinoId: string; tipoDependencia: string; descripcion?: string }
  ) {
    return this.r2.addTopology(actor, body);
  }

  @Get('gestion-ambiental/residuos')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Listar residuos peligrosos RESPEL y RAEE (RF-081)' })
  listWaste(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listHazardousWaste((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('gestion-ambiental/residuos/registro')
  @Roles(UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Registrar disposición de residuo peligroso (RF-081)' })
  registerWaste(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body()
    body: {
      laboratorioId: string;
      tipoResiduo: 'RESPEL' | 'RAEE' | 'BIOPELIGROSO';
      descripcion: string;
      cantidadKg: number;
      manifiestoCodigo?: string;
      operadorDisposicion?: string;
    }
  ) {
    return this.r2.registerHazardousWaste(actor, body);
  }

  @Get('muestras/custodia')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Listar cadena de custodia de muestras (RF-086)' })
  listSampleCustody(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listSampleCustody((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('laboratorios/muestras/custodia')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Registrar muestra en cadena de custodia (RF-086)' })
  registerSampleCustody(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() body: { codigoMuestra: string; laboratorioId: string; descripcion: string }
  ) {
    return this.r2.registerSampleCustody(actor, body);
  }
}
