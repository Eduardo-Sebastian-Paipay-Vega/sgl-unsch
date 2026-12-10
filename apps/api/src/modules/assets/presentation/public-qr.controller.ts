import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { PublicAssetSummaryDto } from '@sgl-unsch/contracts';
import { Public } from '../../../common/decorators/public.decorator';
import { AssetsService } from '../assets.service';

@ApiTags('M2: Activos y Patrimonio')
@Controller('public/activos/qr')
export class PublicQrController {
  constructor(private readonly assetsService: AssetsService) {}

  @Get(':token')
  @Public()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: 'Ficha pública segura vía token QR sin PII (RF-047, RN-ACT-32..34)' })
  getPublicByToken(@Param('token') token: string): Promise<PublicAssetSummaryDto> {
    return this.assetsService.getPublicAssetByQr(token);
  }
}
