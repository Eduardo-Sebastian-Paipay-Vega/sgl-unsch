import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole, type AuditLogDetailDto, type AuditLogEntryDto, type PaginatedResult } from '@sgl-unsch/contracts';
import { Roles } from '../../common/guards/dynamic-rbac.guard';
import { IntegrityService } from './integrity.service';

@ApiTags('M5: Integridad del Núcleo')
@Controller('integrity')
export class IntegrityController {
  constructor(private readonly integrityService: IntegrityService) {}

  @Get('audit-logs')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Visor de pistas de auditoría inmutables WORM (RF-037)',
    description: 'Consulta paginada sobre auditoria_eventos exclusiva para ADMIN'
  })
  async listAuditLogs(
    @Query('usuarioId') usuarioId?: string,
    @Query('entidad') entidad?: string,
    @Query('accion') accion?: string,
    @Query('correlationId') correlationId?: string,
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number
  ): Promise<PaginatedResult<AuditLogEntryDto>> {
    return this.integrityService.queryAuditLogs({
      usuarioId,
      entidad,
      accion,
      correlationId,
      fechaDesde,
      fechaHasta,
      page,
      pageSize
    });
  }

  @Get('audit-logs/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Detalle forense de un evento de auditoría inmutable (RF-037)',
    description: 'Retorna el detalle completo del registro en auditoria_eventos'
  })
  async getAuditLog(@Param('id', ParseUUIDPipe) id: string): Promise<AuditLogDetailDto> {
    return this.integrityService.getAuditLogById(id);
  }
}
