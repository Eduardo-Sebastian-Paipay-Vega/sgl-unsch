import { Inject, Injectable, Logger } from '@nestjs/common';
import { APP_CONFIG } from '../../../config/config.module';
import type { AppConfig } from '../../../config/env.schema';
import { DatabaseService } from '../../../infrastructure/database/database.service';
import { KyselyIntegrityRepository } from '../infrastructure/kysely-integrity.repository';

export interface OutboxEnvelope {
  eventId: string;
  tenantId: string;
  topico: string;
  type: string;
  entidad: string;
  entidadId: string;
  payload: Record<string, unknown>;
  ocurridoEn: string;
}

export type OutboxTransport = (events: OutboxEnvelope[]) => Promise<void>;

/**
 * Despachador de Transactional Outbox (`outbox_despacho` -> Cloudflare Queues, IMP-09).
 * Reclama lotes con `FOR UPDATE SKIP LOCKED` para permitir múltiples réplicas sin duplicar trabajo.
 */
@Injectable()
export class OutboxDispatcherService {
  private readonly logger = new Logger(OutboxDispatcherService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly dbService: DatabaseService,
    private readonly repo: KyselyIntegrityRepository
  ) {}

  async dispatchPendingBatch(
    limit = 25,
    customTransport?: OutboxTransport
  ): Promise<{ claimed: number; published: number; failed: number }> {
    const execBatch = () =>
      this.dbService.transaction(async (trx) => {
        const rows = await this.repo.claimPendingOutboxBatch(trx, limit);
        if (rows.length === 0) {
          return { claimed: 0, published: 0, failed: 0 };
        }

        const envelopes: OutboxEnvelope[] = rows.map((r) => ({
          eventId: r.evento_id,
          tenantId: r.tenant_id,
          topico: r.topico,
          type: r.tipo_evento,
          entidad: r.entidad,
          entidadId: r.entidad_id,
          payload: {
            estadoPrevio: r.estado_previo,
            estadoNuevo: r.estado_nuevo,
            datos: r.datos
          },
          ocurridoEn: r.ocurrido_en instanceof Date ? r.ocurrido_en.toISOString() : String(r.ocurrido_en)
        }));

        try {
          if (customTransport) {
            await customTransport(envelopes);
          } else {
            await this.sendToEdgeQueue(envelopes);
          }
          await this.repo.markOutboxPublished(
            trx,
            rows.map((r) => r.evento_id)
          );
          return { claimed: rows.length, published: rows.length, failed: 0 };
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          this.logger.warn(`Fallo al despachar lote Outbox (${rows.length} eventos): ${msg}`);
          for (const r of rows) {
            await this.repo.markOutboxFailed(trx, r.evento_id, r.intentos + 1, msg);
          }
          return { claimed: rows.length, published: 0, failed: rows.length };
        }
      });

    return typeof this.dbService.withSystemLookup === 'function'
      ? this.dbService.withSystemLookup(execBatch)
      : execBatch();
  }

  private async sendToEdgeQueue(events: OutboxEnvelope[]): Promise<void> {
    if (!this.config.QUEUE_INGEST_URL || !this.config.EDGE_INTERNAL_SECRET) {
      throw new Error('QUEUE_INGEST_URL o EDGE_INTERNAL_SECRET no configurados');
    }
    const res = await fetch(this.config.QUEUE_INGEST_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Edge-Secret': this.config.EDGE_INTERNAL_SECRET
      },
      body: JSON.stringify({ events })
    });
    if (!res.ok) {
      throw new Error(`Edge Queue ingest respondió HTTP ${res.status}`);
    }
  }
}
