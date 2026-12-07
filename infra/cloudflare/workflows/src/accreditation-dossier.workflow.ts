/**
 * Cloudflare Workflow para generación del dossier de acreditación SUNEDU / ICACIT (RF-087, IMP-12).
 * Ejecuta pasos durables independientes y deposita el manifiesto auditable en R2.
 */

export interface AccreditationDossierParams {
  dossierId: string;
  tenantId: string;
  escuelaId: string;
  periodoAcademico: string;
  generadoPorId: string;
}

export interface DossierWorkflowStepLike {
  do<T>(name: string, fn: () => Promise<T>): Promise<T>;
}

export interface DossierWorkflowEnv {
  EVIDENCE_R2: {
    put(key: string, value: string, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  };
  DOMAIN_EVENTS_QUEUE: { send(msg: unknown): Promise<void> };
  DOSSIER_COLLECTOR?: {
    gatherInventory(tenantId: string, escuelaId: string): Promise<Record<string, unknown>>;
    gatherMaintenanceMetrology(tenantId: string, escuelaId: string): Promise<Record<string, unknown>>;
    gatherSstCompliance(tenantId: string, escuelaId: string): Promise<Record<string, unknown>>;
  };
}

export class AccreditationDossierWorkflow {
  constructor(protected readonly env: DossierWorkflowEnv) {}

  async run(
    event: { payload: AccreditationDossierParams },
    step: DossierWorkflowStepLike
  ): Promise<{ dossierId: string; manifestKey: string }> {
    const { dossierId, tenantId, escuelaId, periodoAcademico, generadoPorId } = event.payload;

    const inventory = await step.do('gather-inventory', async () => {
      if (this.env.DOSSIER_COLLECTOR) {
        return this.env.DOSSIER_COLLECTOR.gatherInventory(tenantId, escuelaId);
      }
      return { totalActivos: 0, operativos: 0 };
    });

    const maintenance = await step.do('gather-maintenance-metrology', async () => {
      if (this.env.DOSSIER_COLLECTOR) {
        return this.env.DOSSIER_COLLECTOR.gatherMaintenanceMetrology(tenantId, escuelaId);
      }
      return { preventivosCompletados: 0, calibracionesVigentes: 0 };
    });

    const sst = await step.do('gather-sst', async () => {
      if (this.env.DOSSIER_COLLECTOR) {
        return this.env.DOSSIER_COLLECTOR.gatherSstCompliance(tenantId, escuelaId);
      }
      return { inspeccionesVigentes: 0, hojasMsdsActivas: 0 };
    });

    const manifestKey = `tenants/${tenantId}/dossier_acreditacion/${periodoAcademico}/${dossierId}.json`;
    await step.do('assemble-manifest-r2', async () => {
      const manifest = {
        dossierId,
        tenantId,
        escuelaId,
        periodoAcademico,
        generadoPorId,
        generadoEn: new Date().toISOString(),
        secciones: { inventory, maintenance, sst }
      };
      await this.env.EVIDENCE_R2.put(manifestKey, JSON.stringify(manifest, null, 2), {
        httpMetadata: { contentType: 'application/json' }
      });
    });

    await step.do('notify-queue', async () => {
      await this.env.DOMAIN_EVENTS_QUEUE.send({
        eventId: `wf-dossier-${dossierId}`,
        tenantId,
        type: 'DOSSIER_ACREDITACION_GENERADO',
        payload: { dossierId, escuelaId, periodoAcademico, manifestKey }
      });
    });

    return { dossierId, manifestKey };
  }
}
