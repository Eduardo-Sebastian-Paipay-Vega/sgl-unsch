import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import {
  UserRole,
  type PresignDownloadResponseDto,
  type PresignUploadResponseDto,
  type StorageCategory
} from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { R2StorageService } from '../../../infrastructure/storage/r2-storage.service';

const STORAGE_CATEGORIES: StorageCategory[] = [
  'EVIDENCIA_INCIDENCIA',
  'HOJA_MSDS',
  'CERTIFICADO_METROLOGIA',
  'DOSSIER_ACREDITACION'
];

export class PresignUploadBodyDto {
  @IsIn(STORAGE_CATEGORIES)
  categoria!: StorageCategory;

  @IsString()
  fileName!: string;

  @IsString()
  mimeType!: string;

  @IsInt()
  @Min(1)
  sizeBytes!: number;

  @IsOptional()
  @IsUUID()
  entidadId?: string;
}

@ApiTags('M3: Mesa de Ayuda y SST')
@Controller('evidencias')
export class EvidenciasController {
  constructor(private readonly r2: R2StorageService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Genera URL firmada para subida directa de evidencias/documentos a R2 (RF-020, RNF-SEG-04)' })
  presignUpload(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Body() dto: PresignUploadBodyDto
  ): PresignUploadResponseDto {
    return this.r2.createPresignedUpload(actor.scope?.tenantId, dto);
  }

  @Get('descarga')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Genera URL firmada de descarga desde R2 validando aislamiento por tenant (RF-020)' })
  presignDownload(
    @CurrentUser() actor: AuthenticatedSessionUser,
    @Query('objectKey') objectKey: string
  ): PresignDownloadResponseDto {
    return this.r2.createPresignedDownload(actor.scope?.tenantId, objectKey);
  }
}
