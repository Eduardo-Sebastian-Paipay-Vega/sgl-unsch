import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { MachineAuth } from '../../../common/decorators/machine-auth.decorator';

@ApiTags('M1: Integración Académica (Release 2)')
@Controller('integracion/academica')
export class IntegracionController {
  @Post('sincronizar')
  @MachineAuth()
  @ApiOperation({ summary: 'Ingesta e interoperabilidad con sistemas académicos institucionales (RF-077)' })
  syncExternalCatalog(@Body() body: { periodoAcademico?: string; registros?: unknown[] }) {
    const total = Array.isArray(body?.registros) ? body.registros.length : 0;
    return {
      periodoAcademico: body?.periodoAcademico ?? '2026-II',
      registrosProcesados: total,
      sincronizadoEn: new Date().toISOString()
    };
  }
}
