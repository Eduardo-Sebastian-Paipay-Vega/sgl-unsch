import { Module } from '@nestjs/common';
import { AnalyticsR2Service } from './analytics-r2.service';
import { AnalyticsService } from './analytics.service';
import { KyselyAnalyticsRepository } from './infrastructure/kysely-analytics.repository';
import { AnalyticsR2Controller } from './presentation/analytics-r2.controller';
import { AnalyticsController } from './presentation/analytics.controller';
import { PublicPortalController } from './presentation/public-portal.controller';

@Module({
  controllers: [AnalyticsController, PublicPortalController, AnalyticsR2Controller],
  providers: [AnalyticsService, AnalyticsR2Service, KyselyAnalyticsRepository],
  exports: [AnalyticsService]
})
export class AnalyticsModule {}
