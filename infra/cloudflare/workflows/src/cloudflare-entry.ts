import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from 'cloudflare:workers';
import {
  AccreditationDossierWorkflow,
  type AccreditationDossierParams,
  type DossierWorkflowEnv,
  type DossierWorkflowStepLike
} from './accreditation-dossier.workflow';
import {
  BulkAssetImportWorkflow,
  type BulkImportParams,
  type WorkflowEnv,
  type WorkflowStepLike
} from './bulk-asset-import.workflow';
import { resolveHyperdrivePool, type HyperdriveBinding } from '../../shared/hyperdrive-db';
import { createHyperdriveChunkImporter, createHyperdriveDossierCollector } from './hyperdrive-persistence';

type Env = WorkflowEnv & DossierWorkflowEnv & { HYPERDRIVE?: HyperdriveBinding };

/**
 * Completa el entorno con la persistencia real sobre Hyperdrive. Sin binding válido los Workflows
 * siguen rechazando la ejecución (`*_NOT_CONFIGURED`) en lugar de simular éxito.
 */
export function withHyperdrivePersistence(env: Env): Env {
  const pool = resolveHyperdrivePool(env.HYPERDRIVE);
  if (!pool) return env;
  return {
    ...env,
    CHUNK_IMPORTER: env.CHUNK_IMPORTER ?? createHyperdriveChunkImporter(pool),
    DOSSIER_COLLECTOR: env.DOSSIER_COLLECTOR ?? createHyperdriveDossierCollector(pool)
  };
}

export class BulkAssetImportWorkflowEntrypoint extends WorkflowEntrypoint<Env, BulkImportParams> {
  async run(event: WorkflowEvent<BulkImportParams>, step: WorkflowStep) {
    return new BulkAssetImportWorkflow(withHyperdrivePersistence(this.env)).run({ payload: event.payload }, step as unknown as WorkflowStepLike);
  }
}

export class AccreditationDossierWorkflowEntrypoint extends WorkflowEntrypoint<Env, AccreditationDossierParams> {
  async run(event: WorkflowEvent<AccreditationDossierParams>, step: WorkflowStep) {
    return new AccreditationDossierWorkflow(withHyperdrivePersistence(this.env)).run(
      { payload: event.payload },
      step as unknown as DossierWorkflowStepLike
    );
  }
}

export default {
  async fetch(): Promise<Response> {
    return Response.json({ success: false, code: 'WORKFLOW_ONLY_WORKER' }, { status: 404 });
  }
};
