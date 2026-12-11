import { Module } from '@nestjs/common';
import { AnalyticsR2Service } from './analytics-r2.service';
import { AnalyticsService } from './analytics.service';
import { KyselyAnalyticsRepository } from './infrastructure/kysely-analytics.repository';
import { AnalyticsR2Controller } from './presentation/analytics-r2.controller';
import { AnalyticsController } from './presentation/analytics.controller';
import { PublicPortalController } from './presentation/public-portal.controller';
import {
  LandingMediaAdminController,
  LandingMediaCollectionsAdminController,
  LandingMediaPublicController
} from './presentation/landing-media.controller';
import { LandingMediaService } from './landing-media/landing-media.service';
import { landingMediaStoreProvider } from './landing-media/landing-media.provider';

@Module({
  controllers: [
    AnalyticsController,
    PublicPortalController,
    AnalyticsR2Controller,
    LandingMediaAdminController,
    LandingMediaCollectionsAdminController,
    LandingMediaPublicController
  ],
  providers: [AnalyticsService, AnalyticsR2Service, KyselyAnalyticsRepository, landingMediaStoreProvider, LandingMediaService],
  exports: [AnalyticsService]
})
export class AnalyticsModule {}
