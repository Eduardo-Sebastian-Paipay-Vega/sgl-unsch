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
  CHUNK_IMPORTER?: ChunkImporter;
}

export interface ChunkImportMeta {
  tenantId: string;
  laboratorioId: string;
  usuarioId: string;
  batchId: string;
  idempotencyKey: string;
  /** Cabecera del CSV, para mapear columnas por nombre. */
  header: string[];
  /** Número de fila del archivo (1 = cabecera) correspondiente a la primera línea del bloque. */
  firstRowNumber: number;
}

export type ChunkImporter = (chunk: string[], meta: ChunkImportMeta) => Promise<number>;

const CHUNK_SIZE = 100;

function splitHeader(line: string): string[] {
  return line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
}

export class BulkAssetImportWorkflow {
  constructor(protected readonly env: WorkflowEnv) {}

  async run(
    event: { payload: BulkImportParams },
    step: WorkflowStepLike
  ): Promise<{ batchId: string; totalRows: number; importedRows: number; reportKey: string }> {
    const { batchId, tenantId, laboratorioId, usuarioId, r2ObjectKey } = event.payload;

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

    if (lines.length < 2) {
      throw new Error('BULK_IMPORT_EMPTY: el CSV debe tener cabecera y al menos una fila de datos');
    }
    const header = splitHeader(lines[0]);
    const dataRows = lines.slice(1);
    let importedRows = 0;

    for (let offset = 0, chunkIdx = 0; offset < dataRows.length; offset += CHUNK_SIZE, chunkIdx++) {
      const chunk = dataRows.slice(offset, offset + CHUNK_SIZE);
      const count = await step.do(`import-chunk-${chunkIdx}`, async () => {
        const idempotencyKey = `${batchId}:chunk:${chunkIdx}`;
        if (!this.env.CHUNK_IMPORTER) {
          throw new Error('CHUNK_IMPORTER_NOT_CONFIGURED: la carga no se puede confirmar sin persistencia real');
        }
        return this.env.CHUNK_IMPORTER(chunk, {
          tenantId,
          laboratorioId,
          usuarioId,
          batchId,
          idempotencyKey,
          header,
          firstRowNumber: offset + 2
        });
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
