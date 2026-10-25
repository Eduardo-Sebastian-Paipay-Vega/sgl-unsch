import { Module } from '@nestjs/common';
import { HealthModule } from './modules/health/health.module';
import { IdentityModule } from './modules/identity/identity.module';
import { AssetsModule } from './modules/assets/assets.module';
import { SupportModule } from './modules/support/support.module';
import { AcademicModule } from './modules/academic/academic.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { IntegrityModule } from './modules/integrity/integrity.module';

@Module({
  imports: [
    HealthModule,
    IdentityModule,
    AssetsModule,
    SupportModule,
    AcademicModule,
    AnalyticsModule,
    IntegrityModule
  ]
})
export class AppModule {}
