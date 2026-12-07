import { Module } from '@nestjs/common';
import { AssetsR2Service } from './assets-r2.service';
import { AssetsService } from './assets.service';
import { KyselyAssetsRepository } from './infrastructure/kysely-assets.repository';
import { ActivosController } from './presentation/activos.controller';
import { AssetsR2Controller } from './presentation/assets-r2.controller';
import { CatalogosConfigController } from './presentation/catalogos-config.controller';
import { OperacionesActivosController } from './presentation/operaciones-activos.controller';
import { PublicQrController } from './presentation/public-qr.controller';

@Module({
  controllers: [ActivosController, PublicQrController, CatalogosConfigController, OperacionesActivosController, AssetsR2Controller],
  providers: [KyselyAssetsRepository, AssetsService, AssetsR2Service],
  exports: [AssetsService]
})
export class AssetsModule {}
