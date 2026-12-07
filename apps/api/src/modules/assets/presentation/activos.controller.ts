import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { UserRole, type AssetDetailDto, type AssetSummaryDto, type PaginatedResult } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { formatEtag, parseIfMatchVersion } from '../../../common/http/etag';
import { AssetsService } from '../assets.service';
import {
  ConfirmImportBodyDto,
  CreateAssetBodyDto,
  PrevalidateImportBodyDto,
  UpdateAssetBodyDto,
  UpdateAssetLocationBodyDto,
  UpdateAssetStateBodyDto
} from './assets.dtos';

@ApiTags('M2: Activos y Patrimonio')
@Controller('activos')
export class ActivosController {
  constructor(private readonly assetsService: AssetsService) {}

  // Rutas estáticas SIEMPRE declaradas antes de `:id` (evita LATENT-PARAM-SHADOWING).
  @Get('importar/plantilla')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Descargar plantilla CSV para carga masiva de activos (RF-041)' })
  getImportTemplate() {
    return this.assetsService.getImportTemplateCsv();
  }

  @Post('importar/prevalidar')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Prevalidar lote de activos sin escritura en tabla activos (RF-041)' })
  prevalidateImport(@CurrentUser() actor: AuthenticatedSessionUser, @Body() dto: PrevalidateImportBodyDto) {
    return this.assetsService.prevalidateImport(actor, dto);
  }

  @Post('importar/confirmar')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Confirmar carga masiva atómica con Idempotency-Key (RF-041)' })
  confirmImport(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() dto: ConfirmImportBodyDto,
    @Headers('idempotency-key') idempotencyKey?: string
  ) {
    return this.assetsService.confirmImport(actor, dto.hashLote, idempotencyKey);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Búsqueda multicriterio y filtrado jerárquico de activos (RF-016, RF-017)' })
  list(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Query('q') q?: string,
    @Query('laboratorioId') laboratorioId?: string,
    @Query('categoria') categoria?: string,
    @Query('condicionTecnica') condicionTecnica?: string,
    @Query('disponibilidad') disponibilidad?: string,
    @Query('situacionPatrimonial') situacionPatrimonial?: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number
  ): Promise<PaginatedResult<AssetSummaryDto>> {
    return this.assetsService.listAssets(actor, {
      q,
      laboratorioId,
      categoria,
      condicionTecnica,
      disponibilidad,
      situacionPatrimonial,
      page,
      pageSize
    });
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Alta individual de activo TI con Idempotency-Key (RF-007, RF-009)' })
  create(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() dto: CreateAssetBodyDto,
    @Headers('idempotency-key') idempotencyKey?: string
  ): Promise<AssetDetailDto> {
    return this.assetsService.createAsset(actor, dto, idempotencyKey);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Consulta detallada de ficha técnica y estado (RF-008, RF-015)' })
  async findOne(@Param('id', ParseUUIDPipe) id: string, @Res({ passthrough: true }) res: Response): Promise<AssetDetailDto> {
    const asset = await this.assetsService.getAssetById(id);
    res.setHeader('ETag', formatEtag(asset.version));
    return asset;
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Edición de ficha técnica con concurrencia optimista If-Match (RF-012, RF-039)' })
  async update(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdateAssetBodyDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<AssetDetailDto> {
    const version = parseIfMatchVersion(ifMatch, true)!;
    const updated = await this.assetsService.updateAsset(actor, id, version, dto);
    res.setHeader('ETag', formatEtag(updated.version));
    return updated;
  }

  @Patch(':id/ubicacion')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB)
  @ApiOperation({ summary: 'Actualización de ubicación física y puesto (RF-013)' })
  async updateLocation(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdateAssetLocationBodyDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<AssetDetailDto> {
    const version = parseIfMatchVersion(ifMatch, true)!;
    const updated = await this.assetsService.updateLocation(actor, id, version, dto);
    res.setHeader('ETag', formatEtag(updated.version));
    return updated;
  }

  @Patch(':id/estado')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Transición en ejes desacoplados del activo (RF-014)' })
  async changeState(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdateAssetStateBodyDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<AssetDetailDto> {
    const version = parseIfMatchVersion(ifMatch, true)!;
    const updated = await this.assetsService.changeState(actor, id, version, dto.eje, dto.valor, dto.motivo);
    res.setHeader('ETag', formatEtag(updated.version));
    return updated;
  }

  @Get(':id/qr')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Generación y renderizado de etiqueta QR del activo (RF-010)' })
  getQr(@Param('id', ParseUUIDPipe) id: string) {
    return this.assetsService.getAssetQrLabel(id);
  }
}
