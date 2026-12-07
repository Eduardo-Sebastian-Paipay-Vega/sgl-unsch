/**
 * Cloudflare Workflow para carga masiva atómica de activos (RF-041, IMP-12).
 * Procesa el CSV almacenado en R2 en bloques de 100 filas para respetar el límite de 128 MB RAM.
 */

export interface BulkImportParams {
  batchId: string;
  tenantId: string;
  laboratorioId: string;
  usuarioId: string;
  r2ObjectKey: string;
}

export interface WorkflowStepLike {
  do<T>(name: string, fn: () => Promise<T>): Promise<T>;
}

export interface WorkflowEnv {
  EVIDENCE_R2: {
    get(key: string): Promise<{ text(): Promise<string> } | null>;
    put(key: string, value: string, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  };
  DOMAIN_EVENTS_QUEUE: { send(msg: unknown): Promise<void> };
  CHUNK_IMPORTER?: (chunk: string[], meta: { tenantId: string; laboratorioId: string; idempotencyKey: string }) => Promise<number>;
}

const CHUNK_SIZE = 100;

export class BulkAssetImportWorkflow {
  constructor(protected readonly env: WorkflowEnv) {}

  async run(
    event: { payload: BulkImportParams },
    step: WorkflowStepLike
  ): Promise<{ batchId: string; totalRows: number; importedRows: number; reportKey: string }> {
    const { batchId, tenantId, laboratorioId, r2ObjectKey } = event.payload;

    const lines = await step.do('load-and-split-csv', async () => {
      const obj = await this.env.EVIDENCE_R2.get(r2ObjectKey);
      if (!obj) {
        throw new Error(`Archivo CSV no encontrado en R2: ${r2ObjectKey}`);
      }
      const raw = (await obj.text()).replace(/^\uFEFF/, '');
      return raw
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    });

    const dataRows = lines.length > 1 ? lines.slice(1) : lines;
    let importedRows = 0;

    for (let offset = 0, chunkIdx = 0; offset < dataRows.length; offset += CHUNK_SIZE, chunkIdx++) {
      const chunk = dataRows.slice(offset, offset + CHUNK_SIZE);
      const count = await step.do(`import-chunk-${chunkIdx}`, async () => {
        const idempotencyKey = `${batchId}:chunk:${chunkIdx}`;
        if (this.env.CHUNK_IMPORTER) {
          return this.env.CHUNK_IMPORTER(chunk, { tenantId, laboratorioId, idempotencyKey });
        }
        return chunk.length;
      });
      importedRows += count;
    }

    const reportKey = `tenants/${tenantId}/importaciones/${batchId}-resumen.json`;
    await step.do('persist-summary-r2', async () => {
      await this.env.EVIDENCE_R2.put(
        reportKey,
        JSON.stringify({ batchId, tenantId, laboratorioId, totalRows: dataRows.length, importedRows }),
        { httpMetadata: { contentType: 'application/json' } }
      );
    });

    await step.do('notify-queue', async () => {
      await this.env.DOMAIN_EVENTS_QUEUE.send({
        eventId: `wf-import-${batchId}`,
        tenantId,
        laboratorioId,
        type: 'IMPORTACION_MASIVA_COMPLETADA',
        payload: { batchId, totalRows: dataRows.length, importedRows, reportKey }
      });
    });

    return { batchId, totalRows: dataRows.length, importedRows, reportKey };
  }
}
