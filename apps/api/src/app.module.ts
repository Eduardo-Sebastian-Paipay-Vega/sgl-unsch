import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppConfigModule, APP_CONFIG } from './config/config.module';
import type { AppConfig } from './config/env.schema';
import { DynamicRbacGuard } from './common/guards/dynamic-rbac.guard';
import { DatabaseModule } from './infrastructure/database/database.module';
import { LoggingModule } from './infrastructure/logging/logging.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { HealthModule } from './modules/health/health.module';
import { IdentityModule } from './modules/identity/identity.module';
import { AssetsModule } from './modules/assets/assets.module';
import { SupportModule } from './modules/support/support.module';
import { AcademicModule } from './modules/academic/academic.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { IntegrityModule } from './modules/integrity/integrity.module';

@Module({
  imports: [
    AppConfigModule,
    LoggingModule,
    DatabaseModule,
    RedisModule,
    // Límite de peticiones por IP (OWASP API4: consumo de recursos sin restricción).
    // En memoria del proceso; al escalar a varias réplicas se moverá a Redis.
    ThrottlerModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => [{ ttl: config.THROTTLE_TTL_MS, limit: config.THROTTLE_LIMIT }]
    }),
    HealthModule,
    IdentityModule,
    AssetsModule,
    SupportModule,
    AcademicModule,
    AnalyticsModule,
    IntegrityModule
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: DynamicRbacGuard }
  ]
})
export class AppModule {}
