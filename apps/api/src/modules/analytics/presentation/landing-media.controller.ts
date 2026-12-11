import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import {
  LANDING_MEDIA_MAX_UPLOAD_BYTES,
  UserRole,
  type LandingMediaCollectionStatusDto,
  type LandingMediaItemUploadResultDto,
  type LandingMediaManifestV2,
  type LandingMediaSlotStatusDto,
  type LandingMediaUploadResultDto
} from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { SkipTransform } from '../../../common/interceptors/transform.interceptor';
import { parseIfMatchRevision } from '../../../common/http/etag';
import { LandingMediaService, type LandingMediaActor } from '../landing-media/landing-media.service';
import {
  CreateLandingMediaItemBodyDto,
  ReorderLandingMediaItemsBodyDto,
  UpdateLandingMediaItemBodyDto
} from './landing-media.dtos';

interface UploadedImage {
  buffer: Buffer;
  size: number;
}

function actorFrom(user: AuthenticatedSessionUser | undefined, req: Request): LandingMediaActor {
  return { id: user?.id, email: user?.email, ip: req.ip, userAgent: req.header('user-agent') ?? undefined };
}

/**
 * Administración de las imágenes del portal por slot (solo ADMIN). Los slots fijos (`patron-andino`, `logo`) siguen
 * aquí; portada y capturas se gestionan por colección en `landing/colecciones`.
 */
@ApiTags('Public Portal (M4)')
@Controller('landing/imagenes')
export class LandingMediaAdminController {
  constructor(private readonly media: LandingMediaService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Lista las imágenes fijas del landing (patrón andino y logotipo) con su reemplazo vigente' })
  list(): Promise<LandingMediaSlotStatusDto[]> {
    return this.media.listSlots();
  }

  @Post(':slot')
  @Roles(UserRole.ADMIN)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Reemplaza una imagen fija del landing (patrón andino o logotipo): la convierte a WebP y la publica en R2' })
  @UseInterceptors(
    FileInterceptor('archivo', { limits: { fileSize: LANDING_MEDIA_MAX_UPLOAD_BYTES, files: 1, fields: 0 } })
  )
  replace(
    @Param('slot') slot: string,
    @UploadedFile() file: UploadedImage | undefined,
    @CurrentUser() user: AuthenticatedSessionUser,
    @Req() req: Request
  ): Promise<LandingMediaUploadResultDto> {
    return this.media.replace(slot, file, actorFrom(user, req));
  }

  @Delete(':slot')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Restaura la imagen fija original del landing (quita el reemplazo)' })
  restore(
    @Param('slot') slot: string,
    @CurrentUser() user: AuthenticatedSessionUser,
    @Req() req: Request
  ): Promise<LandingMediaSlotStatusDto> {
    return this.media.restore(slot, actorFrom(user, req));
  }
}

/**
 * Administración de las colecciones de imágenes del portal (portada y capturas, solo ADMIN). Cada escritura exige la
 * cabecera `If-Match` con la `revision` que devolvió la última lectura; si otro ADMIN cambió algo, responde 412.
 */
@ApiTags('Public Portal (M4)')
@Controller('landing/colecciones')
export class LandingMediaCollectionsAdminController {
  constructor(private readonly media: LandingMediaService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Lista las colecciones de imágenes del landing con sus items y la revisión vigente' })
  list(): Promise<LandingMediaCollectionStatusDto[]> {
    return this.media.listCollections();
  }

  @Post(':coleccion/items')
  @Roles(UserRole.ADMIN)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Agrega una imagen a la colección: la convierte a WebP y la publica en R2' })
  @UseInterceptors(
    FileInterceptor('archivo', { limits: { fileSize: LANDING_MEDIA_MAX_UPLOAD_BYTES, files: 1, fields: 4 } })
  )
  addItem(
    @Param('coleccion') coleccion: string,
    @UploadedFile() file: UploadedImage | undefined,
    @Body() dto: CreateLandingMediaItemBodyDto,
    @Headers('if-match') ifMatch: string | undefined,
    @CurrentUser() user: AuthenticatedSessionUser,
    @Req() req: Request
  ): Promise<LandingMediaItemUploadResultDto> {
    return this.media.addItem(coleccion, file, dto, parseIfMatchRevision(ifMatch), actorFrom(user, req));
  }

  @Post(':coleccion/items/:id/archivo')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Cambia el archivo de una imagen conservando su posición y sus textos' })
  @UseInterceptors(
    FileInterceptor('archivo', { limits: { fileSize: LANDING_MEDIA_MAX_UPLOAD_BYTES, files: 1, fields: 0 } })
  )
  replaceItemFile(
    @Param('coleccion') coleccion: string,
    @Param('id') id: string,
    @UploadedFile() file: UploadedImage | undefined,
    @Headers('if-match') ifMatch: string | undefined,
    @CurrentUser() user: AuthenticatedSessionUser,
    @Req() req: Request
  ): Promise<LandingMediaItemUploadResultDto> {
    return this.media.replaceItemFile(coleccion, id, file, parseIfMatchRevision(ifMatch), actorFrom(user, req));
  }

  @Patch(':coleccion/items/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Edita el texto alternativo, el pie, el área o la ruta de una imagen' })
  updateItem(
    @Param('coleccion') coleccion: string,
    @Param('id') id: string,
    @Body() dto: UpdateLandingMediaItemBodyDto,
    @Headers('if-match') ifMatch: string | undefined,
    @CurrentUser() user: AuthenticatedSessionUser,
    @Req() req: Request
  ): Promise<LandingMediaCollectionStatusDto> {
    return this.media.updateItem(coleccion, id, dto, parseIfMatchRevision(ifMatch), actorFrom(user, req));
  }

  @Put(':coleccion/orden')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Define el orden de las imágenes de la colección (todas, sin repetir)' })
  reorder(
    @Param('coleccion') coleccion: string,
    @Body() dto: ReorderLandingMediaItemsBodyDto,
    @Headers('if-match') ifMatch: string | undefined,
    @CurrentUser() user: AuthenticatedSessionUser,
    @Req() req: Request
  ): Promise<LandingMediaCollectionStatusDto> {
    return this.media.reorder(coleccion, dto.ids, parseIfMatchRevision(ifMatch), actorFrom(user, req));
  }

  @Delete(':coleccion/items/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Quita una imagen de la colección (el objeto de R2 se conserva)' })
  removeItem(
    @Param('coleccion') coleccion: string,
    @Param('id') id: string,
    @Headers('if-match') ifMatch: string | undefined,
    @CurrentUser() user: AuthenticatedSessionUser,
    @Req() req: Request
  ): Promise<LandingMediaCollectionStatusDto> {
    return this.media.removeItem(coleccion, id, parseIfMatchRevision(ifMatch), actorFrom(user, req));
  }
}

/**
 * Lectura pública del manifiesto e imágenes. En Cloudflare el edge-gateway atiende estas rutas
 * directamente desde R2 (sin despertar el Container); aquí quedan para el desarrollo local.
 */
@ApiTags('Public Portal (M4)')
@Public()
@SkipTransform()
@Controller('public/landing-media')
export class LandingMediaPublicController {
  constructor(private readonly media: LandingMediaService) {}

  @Get('manifest.json')
  @ApiOperation({ summary: 'Manifiesto de imágenes reemplazadas del landing' })
  async manifest(@Res({ passthrough: true }) res: Response): Promise<LandingMediaManifestV2> {
    res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=30');
    return this.media.readManifest();
  }

  @Get(':prefijo/:file')
  @ApiOperation({ summary: 'Imagen WebP publicada (nombre por contenido, caché inmutable)' })
  async image(
    @Param('prefijo') prefijo: string,
    @Param('file') file: string,
    @Res({ passthrough: true }) res: Response
  ): Promise<StreamableFile> {
    const data = await this.media.readPublicObject(prefijo, file);
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(data);
  }
}
