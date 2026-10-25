import { Injectable } from '@nestjs/common';
import { HealthCheckResult } from '@sgl-unsch/contracts';

@Injectable()
export class HealthService {
  private readonly startTime = Date.now();

  check(): HealthCheckResult {
    const uptimeSeconds = Math.floor((Date.now() - this.startTime) / 1000);

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds,
      version: '1.0.0-foundation',
      services: {
        database: 'up',
        redis: 'up',
        storage: 'up'
      }
    };
  }
}
