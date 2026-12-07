import { Body, Controller, Headers, Param, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import type { IncidentSummaryDto } from '@sgl-unsch/contracts';
import { Public } from '../../../common/decorators/public.decorator';
import { SupportService } from '../support.service';
import { PublicQrIncidentBodyDto } from './support.dtos';

@ApiTags('M3: Mesa de Ayuda y SST')
@Controller('public/activos/qr')
export class PublicQrIncidentsController {
  constructor(private readonly supportService: SupportService) {}

  @Post(':token/incidencias')
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Reporte anónimo y directo de avería vía QR público (P-02, RF-047, RF-059)' })
  createAnonymousQrReport(
    @Param('token') token: string,
    @Body() dto: PublicQrIncidentBodyDto,
    @Req() req: Request & { id?: unknown },
    @Headers('idempotency-key') idempotencyKey?: string
  ): Promise<IncidentSummaryDto> {
    return this.supportService.createAnonymousQrIncident(token, dto, {
      ip: req.ip ?? null,
      userAgent: req.header('user-agent') ?? null,
      correlationId: req.id ? String(req.id) : null,
      idempotencyKey
    });
  }
}
