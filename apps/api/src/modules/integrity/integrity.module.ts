import { Global, Module } from '@nestjs/common';
import { AuditWriterService } from './application/audit-writer.service';
import { IdempotencyService } from './application/idempotency.service';
import { OutboxDispatcherService } from './application/outbox-dispatcher.service';
import { KyselyIntegrityRepository } from './infrastructure/kysely-integrity.repository';
import { IntegrityController } from './integrity.controller';
import { IntegrityService } from './integrity.service';

@Global()
@Module({
  controllers: [IntegrityController],
  providers: [KyselyIntegrityRepository, AuditWriterService, IdempotencyService, OutboxDispatcherService, IntegrityService],
  exports: [AuditWriterService, IdempotencyService, OutboxDispatcherService, IntegrityService]
})
export class IntegrityModule {}
