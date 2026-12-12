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
  DOSSIER_COLLECTOR?: DossierCollector;
  /** Worker `evidence-pdf` (Browser Rendering, CHG-0008). Opcional: sin él solo se genera el JSON. */
  EVIDENCE_PDF_SVC?: { fetch(req: Request): Promise<Response> };
  EDGE_INTERNAL_SECRET?: string;
}

export interface DossierCollector {
  gatherInventory(tenantId: string, escuelaId: string): Promise<Record<string, unknown>>;
  gatherMaintenanceMetrology(tenantId: string, escuelaId: string): Promise<Record<string, unknown>>;
  gatherSstCompliance(tenantId: string, escuelaId: string): Promise<Record<string, unknown>>;
}

export class AccreditationDossierWorkflow {
  constructor(protected readonly env: DossierWorkflowEnv) {}

  async run(
    event: { payload: AccreditationDossierParams },
    step: DossierWorkflowStepLike
  ): Promise<{ dossierId: string; manifestKey: string; pdfKey?: string }> {
    const { dossierId, tenantId, escuelaId, periodoAcademico, generadoPorId } = event.payload;
    if (!this.env.DOSSIER_COLLECTOR) {
      throw new Error('DOSSIER_COLLECTOR_NOT_CONFIGURED: no se generará un dossier sin datos reales');
    }

    const inventory = await step.do('gather-inventory', async () => {
      return this.env.DOSSIER_COLLECTOR!.gatherInventory(tenantId, escuelaId);
    });

    const maintenance = await step.do('gather-maintenance-metrology', async () => {
      return this.env.DOSSIER_COLLECTOR!.gatherMaintenanceMetrology(tenantId, escuelaId);
    });

    const sst = await step.do('gather-sst', async () => {
      return this.env.DOSSIER_COLLECTOR!.gatherSstCompliance(tenantId, escuelaId);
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

    // El PDF es un complemento: si Browser Rendering falla, el dossier sigue válido con su JSON (D-EM-04).
    const pdfKey = await step.do('render-pdf', async () => {
      if (!this.env.EVIDENCE_PDF_SVC || !this.env.EDGE_INTERNAL_SECRET) return null;
      try {
        const res = await this.env.EVIDENCE_PDF_SVC.fetch(
          new Request('https://evidence-pdf/internal/evidence-pdf', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-edge-secret': this.env.EDGE_INTERNAL_SECRET },
            body: JSON.stringify({ tenantId, periodoAcademico, dossierId })
          })
        );
        if (!res.ok) return null;
        const out = (await res.json()) as { pdfKey?: string };
        return out.pdfKey ?? null;
      } catch {
        return null;
      }
    });

    await step.do('notify-queue', async () => {
      await this.env.DOMAIN_EVENTS_QUEUE.send({
        eventId: `wf-dossier-${dossierId}`,
        tenantId,
        type: 'DOSSIER_ACREDITACION_GENERADO',
        payload: { dossierId, escuelaId, periodoAcademico, manifestKey, ...(pdfKey ? { pdfKey } : {}) }
      });
    });

    return pdfKey ? { dossierId, manifestKey, pdfKey } : { dossierId, manifestKey };
  }
}
