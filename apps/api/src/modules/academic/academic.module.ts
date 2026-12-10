import { Module } from '@nestjs/common';
import { AssetsModule } from '../assets/assets.module';
import { AcademicR2Service } from './academic-r2.service';
import { AcademicService } from './academic.service';
import { KyselyAcademicRepository } from './infrastructure/kysely-academic.repository';
import { AcademicR2Controller } from './presentation/academic-r2.controller';
import { AcademicoController } from './presentation/academico.controller';

@Module({
  imports: [AssetsModule],
  controllers: [AcademicoController, AcademicR2Controller],
  providers: [AcademicService, AcademicR2Service, KyselyAcademicRepository],
  exports: [AcademicService]
})
export class AcademicModule {}
