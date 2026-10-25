import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse } from '@nestjs/swagger';
import { AssetsService } from './assets.service';
import {
  AssetSummaryDto,
  CreateAssetDto,
  PublicAssetSummaryDto,
  AssetTransferRequestDto,
  PaginatedResult
} from '@sgl-unsch/contracts';

@ApiTags('M2: Activos y Patrimonio')
@Controller('assets')
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Get()
  @ApiOperation({
    summary: 'Listado y Filtrado de Activos (RF-015)',
    description: 'Consulta paginada del catálogo de bienes de los laboratorios UNSCH'
  })
  async list(@Query() query: Record<string, unknown>): Promise<PaginatedResult<AssetSummaryDto>> {
    return this.assetsService.listAssets(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Ficha Técnica de Activo (RF-009)',
    description: 'Retorna especificaciones de hardware, estado y ubicación del bien'
  })
  async getById(@Param('id') id: string): Promise<AssetSummaryDto> {
    return this.assetsService.findById(id);
  }

  @Get('public/qr/:qrCode')
  @ApiOperation({
    summary: 'Consulta Pública Móvil de QR (RF-011)',
    description: 'Retorna resumen técnico seguro sin exponer datos personales ni costos'
  })
  async getByQrCode(@Param('qrCode') qrCode: string): Promise<PublicAssetSummaryDto> {
    return this.assetsService.findByQrCode(qrCode);
  }

  @Post()
  @ApiOperation({
    summary: 'Registro de Activo (RF-007)',
    description: 'Registra un nuevo bien con código patrimonial institucional'
  })
  @SwaggerResponse({ status: 201, description: 'Activo creado con éxito' })
  async create(@Body() dto: CreateAssetDto): Promise<AssetSummaryDto> {
    return this.assetsService.createAsset(dto);
  }

  @Post('transfers')
  @ApiOperation({
    summary: 'Traslado Inter-Laboratorio (RF-013)',
    description: 'Registra el traslado físico y formal de un bien patrimonial'
  })
  async transfer(@Body() dto: AssetTransferRequestDto): Promise<{ transferId: string }> {
    return this.assetsService.transferAsset(dto);
  }
}
