import { Injectable, Logger } from '@nestjs/common';
import type { Transaction } from 'kysely';
import type { Database } from '../../../infrastructure/database/database.types';
import type { AuditRecordInput, DomainEventInput } from '../domain/integrity.types';
import { KyselyIntegrityRepository } from '../infrastructure/kysely-integrity.repository';

/**
 * Puerto público de auditoría inmutable (RF-037, C-17, RN-SEG-20).
 * Debe invocarse dentro de la misma transacción `trx` que la mutación de dominio.
 */
@Injectable()
export class AuditWriterService {
  private readonly logger = new Logger(AuditWriterService.name);

  constructor(private readonly repo: KyselyIntegrityRepository) {}

  async record(trx: Transaction<Database> | undefined, input: AuditRecordInput): Promise<void> {
    await this.repo.insertAudit(trx, input);
  }

  async recordDomainEvent(trx: Transaction<Database> | undefined, input: DomainEventInput): Promise<void> {
    await this.repo.insertDomainEvent(trx, input);
  }

  /** Registro no transaccional para eventos de seguridad como ACCESS_DENIED (403). */
  async recordSecurityBestEffort(input: AuditRecordInput): Promise<void> {
    try {
      await this.repo.insertAudit(undefined, input);
    } catch (err) {
      this.logger.warn(`No se pudo persistir evento de seguridad ${input.accion}: ${(err as Error).message}`);
    }
  }
}
