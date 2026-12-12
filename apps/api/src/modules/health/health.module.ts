import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { OperationalMetricsService } from './operational-metrics.service';

@Module({
  controllers: [HealthController],
  providers: [HealthService, OperationalMetricsService],
  exports: [HealthService, OperationalMetricsService]
})
export class HealthModule {}
