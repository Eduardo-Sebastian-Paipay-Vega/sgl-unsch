import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole, type AssetCategoryDto } from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { AssetsService } from '../assets.service';
import { UpsertLabTypeBodyDto } from './assets.dtos';

@ApiTags('M2: Activos y Patrimonio')
@Controller()
export class CatalogosConfigController {
  constructor(private readonly assetsService: AssetsService) {}

  @Get('catalogos/categorias')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Catálogo taxonómico de categorías de activo (RF-011)' })
  listCategories(): Promise<AssetCategoryDto[]> {
    return this.assetsService.listCategories();
  }

  @Get('configuracion/tipos-laboratorio')
  @Roles(UserRole.ADMIN, UserRole.RESPONSABLE_FACULTAD, UserRole.RESPONSABLE_LAB, UserRole.TECNICO)
  @ApiOperation({ summary: 'Tipos de laboratorio y esquemas de atributos JSON Schema (RF-060)' })
  listLabTypes() {
    return this.assetsService.listLabTypes();
  }

  @Post('configuracion/tipos-laboratorio')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Parametrizar tipo de laboratorio y esquema de atributos (RF-060)' })
  upsertLabType(@CurrentUser() actor: AuthenticatedSessionUser, @Body() dto: UpsertLabTypeBodyDto) {
    return this.assetsService.upsertLabType(actor, dto);
  }
}
