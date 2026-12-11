import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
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
  type LandingMediaManifest,
  type LandingMediaSlotStatusDto,
  type LandingMediaUploadResultDto
} from '@sgl-unsch/contracts';
import { CurrentUser, type AuthenticatedSessionUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../common/guards/dynamic-rbac.guard';
import { SkipTransform } from '../../../common/interceptors/transform.interceptor';
import { LandingMediaService, type LandingMediaActor } from '../landing-media/landing-media.service';

interface UploadedImage {
  buffer: Buffer;
  size: number;
}

function actorFrom(user: AuthenticatedSessionUser | undefined, req: Request): LandingMediaActor {
  return { id: user?.id, email: user?.email, ip: req.ip, userAgent: req.header('user-agent') ?? undefined };
}

/** Administración de las imágenes del portal público (solo ADMIN). */
@ApiTags('Public Portal (M4)')
@Controller('landing/imagenes')
export class LandingMediaAdminController {
  constructor(private readonly media: LandingMediaService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Lista las imágenes del landing con su reemplazo vigente' })
  list(): Promise<LandingMediaSlotStatusDto[]> {
    return this.media.listSlots();
  }

  @Post(':slot')
  @Roles(UserRole.ADMIN)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Reemplaza una imagen del landing: la convierte a WebP y la publica en R2' })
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
  @ApiOperation({ summary: 'Restaura la imagen original del landing (quita el reemplazo)' })
  restore(
    @Param('slot') slot: string,
    @CurrentUser() user: AuthenticatedSessionUser,
    @Req() req: Request
  ): Promise<LandingMediaSlotStatusDto> {
    return this.media.restore(slot, actorFrom(user, req));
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
  async manifest(@Res({ passthrough: true }) res: Response): Promise<LandingMediaManifest> {
    res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=30');
    return this.media.readManifest();
  }

  @Get(':slot/:file')
  @ApiOperation({ summary: 'Imagen WebP publicada (nombre por contenido, caché inmutable)' })
  async image(
    @Param('slot') slot: string,
    @Param('file') file: string,
    @Res({ passthrough: true }) res: Response
  ): Promise<StreamableFile> {
    const data = await this.media.readPublicObject(slot, file);
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(data);
  }
}
