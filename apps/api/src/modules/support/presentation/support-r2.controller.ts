import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { SupportR2Service } from '../support-r2.service';

@ApiTags('M3: Soporte y Metrología (Release 2/3)')
@Controller()
export class SupportR2Controller {
  constructor(private readonly r2: SupportR2Service) {}

  @Patch('incidencias/:id/conformidad')
  @Roles(UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Validar conformidad y cierre o reapertura de incidencia (RF-045)' })
  recordConformity(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { conforme: boolean; observacion?: string }
  ) {
    return this.r2.recordConformity(actor, id, body);
  }

  @Get('mantenimientos/alertas')
  @Roles(UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Alertas de mantenimiento preventivo y calibraciones (RF-028)' })
  listAlerts(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listMaintenanceAlerts((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('mantenimientos/:id/repuestos')
  @Roles(UserRole.TECNICO)
  @ApiOperation({ summary: 'Asociar y descontar repuestos en mantenimiento correctivo (RF-029)' })
  attachParts(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { repuestoId: string; cantidad: number; motivo?: string }
  ) {
    return this.r2.attachMaintenanceParts(actor, id, body);
  }

  @Get('metrologia/calibraciones')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Listar calibraciones de instrumentos (RF-061, RF-075)' })
  listCalibrations(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listCalibrations((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('instrumentos/:id/calibraciones')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Registrar calibración metrológica (RF-061)' })
  recordCalibration(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    body: {
      laboratorioCalibrador: string;
      patronReferencia: string;
      incertidumbre: string;
      fechaCalibracion: string;
      proximaCalibracion: string;
      resultado: 'CONFORME' | 'NO_CONFORME';
    }
  ) {
    return this.r2.recordCalibration(actor, id, body);
  }

  @Post('metrologia/certificados')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Emitir certificado metrológico ISO/IEC 17025 (RF-075)' })
  issueCertificate(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() body: { calibracionId: string; numeroCertificado: string; normaAplicada?: string; archivoObjectKey?: string; emitidoEn?: string }
  ) {
    return this.r2.issueCalibrationCertificate(actor, body);
  }

  @Get('mantenimiento/repuestos')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Listar existencias de almacén de repuestos (RF-068)' })
  listSpareParts(@CurrentUser() actor: AuthenticatedSessionUser) {
    return this.r2.listSpareParts((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'));
  }

  @Post('mantenimiento/repuestos/despacho')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Despachar repuestos de almacén (RF-068)' })
  dispatchSparePart(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() body: { repuestoId: string; mantenimientoId?: string; cantidad: number; motivo?: string }
  ) {
    return this.r2.dispatchSparePart(actor, body);
  }

  @Get('conocimiento/articulos')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Consultar base de conocimientos técnicos (RF-073)' })
  listKnowledge(@CurrentUser() actor: AuthenticatedSessionUser, @Query('q') q?: string) {
    return this.r2.listKnowledgeArticles((actor.scope?.tenantId ?? '00000000-0000-4000-8000-000000000001'), q);
  }

  @Post('conocimiento/articulos')
  @Roles(UserRole.ADMIN, UserRole.TECNICO)
  @ApiOperation({ summary: 'Publicar artículo en base de conocimientos (RF-073)' })
  createKnowledge(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() body: { titulo: string; categoriaFalla: string; sintomas: string; solucionPasos: string }
  ) {
    return this.r2.createKnowledgeArticle(actor, body);
  }
}
