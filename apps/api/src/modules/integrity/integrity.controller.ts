import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { IntegrityService, AuditLogQueryDto } from './integrity.service';

@ApiTags('M5: Integridad del Núcleo')
@Controller('integrity')
export class IntegrityController {
  constructor(private readonly integrityService: IntegrityService) {}

  @Get('audit-logs')
  @ApiOperation({
    summary: 'Consulta de Auditoría Inmutable (RF-037)',
    description: 'Pistas forenses de mutación de datos según Ley N.º 29733'
  })
  async queryLogs(@Query() query: AuditLogQueryDto): Promise<{ total: number; logs: unknown[] }> {
    return this.integrityService.queryAuditLogs(query);
  }
}
