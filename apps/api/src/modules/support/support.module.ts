import { Module } from '@nestjs/common';
import { AssetsModule } from '../assets/assets.module';
import { KyselySupportRepository } from './infrastructure/kysely-support.repository';
import { EvidenciasController } from './presentation/evidencias.controller';
import { IncidenciasController } from './presentation/incidencias.controller';
import { MantenimientosController } from './presentation/mantenimientos.controller';
import { PublicQrIncidentsController } from './presentation/public-qr-incidents.controller';
import { SstKitsController } from './presentation/sst-kits.controller';
import { SupportR2Controller } from './presentation/support-r2.controller';
import { SupportR2Service } from './support-r2.service';
import { SupportService } from './support.service';

@Module({
  imports: [AssetsModule],
  controllers: [
    IncidenciasController,
    MantenimientosController,
    SstKitsController,
    PublicQrIncidentsController,
    EvidenciasController,
    SupportR2Controller
  ],
  providers: [KyselySupportRepository, SupportService, SupportR2Service],
  exports: [SupportService]
})
export class SupportModule {}
