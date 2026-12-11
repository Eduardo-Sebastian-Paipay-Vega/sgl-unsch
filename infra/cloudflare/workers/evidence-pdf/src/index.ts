import puppeteer from '@cloudflare/puppeteer';
import { renderDossierHtml } from './html';

/** Subconjunto de R2 que usa el Worker (permite simularlo en pruebas). */
export interface R2Like {
  get(key: string): Promise<{ text(): Promise<string> } | null>;
  put(key: string, value: ArrayBuffer | Uint8Array, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
}

export interface EvidencePdfEnv {
  EVIDENCE_R2: R2Like;
  EDGE_INTERNAL_SECRET?: string;
  /** Binding de Browser Rendering. */
  BROWSER?: unknown;
  /** Motor alternativo (pruebas): convierte HTML en PDF. */
  PDF_ENGINE?: (html: string) => Promise<Uint8Array>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PERIODO = /^[0-9]{4}-(I|II|[0-9]{1,2})$/;
const MAX_PDF_BYTES = 20 * 1024 * 1024;

/** Claves de R2 derivadas de identificadores validados; el cliente nunca aporta una clave. */
export function dossierKeys(tenantId: string, periodo: string, dossierId: string): { manifestKey: string; pdfKey: string } | null {
  if (!UUID.test(tenantId) && !/^[a-z0-9-]{1,40}$/i.test(tenantId)) return null;
  if (!PERIODO.test(periodo) || !/^[a-z0-9-]{1,64}$/i.test(dossierId)) return null;
  const base = `tenants/${tenantId}/dossier_acreditacion/${periodo}/${dossierId}`;
  return { manifestKey: `${base}.json`, pdfKey: `${base}.pdf` };
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!;
  return diff === 0;
}

async function htmlToPdf(html: string, env: EvidencePdfEnv): Promise<Uint8Array> {
  if (env.PDF_ENGINE) return env.PDF_ENGINE(html);
  if (!env.BROWSER) throw Object.assign(new Error('BROWSER_NOT_CONFIGURED'), { code: 'BROWSER_NOT_CONFIGURED' });
  const browser = await puppeteer.launch(env.BROWSER as Parameters<typeof puppeteer.launch>[0]);
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    // El HTML es autocontenido: se bloquea toda petición saliente.
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      if (req.url().startsWith('data:') || req.url() === 'about:blank') void req.continue();
      else void req.abort();
    });
    await page.setContent(html, { waitUntil: 'load', timeout: 20_000 });
    const pdf = await page.pdf({
      format: 'a4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate:
        '<div style="font-size:8px;width:100%;text-align:center;color:#555">SGL-UNSCH · Dossier de acreditación · Página <span class="pageNumber"></span> de <span class="totalPages"></span></div>',
      margin: { top: '18mm', bottom: '18mm', left: '14mm', right: '14mm' }
    });
    return pdf;
  } finally {
    await browser.close().catch(() => undefined);
  }
}

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status });
}

export async function handleRequest(request: Request, env: EvidencePdfEnv): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === 'GET' && url.pathname === '/health/live') return json(200, { status: 'ok', worker: 'evidence-pdf' });
  if (request.method !== 'POST' || url.pathname !== '/internal/evidence-pdf') return json(404, { success: false, code: 'NOT_FOUND' });

  const secret = request.headers.get('x-edge-secret') ?? '';
  if (!env.EDGE_INTERNAL_SECRET || !timingSafeEqual(secret, env.EDGE_INTERNAL_SECRET)) {
    return json(401, { success: false, code: 'UNAUTHORIZED' });
  }

  const body = (await request.json().catch(() => null)) as { tenantId?: string; periodoAcademico?: string; dossierId?: string } | null;
  const keys = body ? dossierKeys(String(body.tenantId ?? ''), String(body.periodoAcademico ?? ''), String(body.dossierId ?? '')) : null;
  if (!keys) return json(400, { success: false, code: 'INVALID_REQUEST' });

  const object = await env.EVIDENCE_R2.get(keys.manifestKey);
  if (!object) return json(404, { success: false, code: 'MANIFEST_NOT_FOUND' });

  let manifest: Record<string, unknown>;
  try {
    manifest = JSON.parse(await object.text()) as Record<string, unknown>;
  } catch {
    return json(422, { success: false, code: 'MANIFEST_INVALID' });
  }
  // El manifiesto debe pertenecer al tenant y dossier pedidos (evita servir datos cruzados).
  if (manifest.tenantId !== body!.tenantId || manifest.dossierId !== body!.dossierId) {
    return json(422, { success: false, code: 'MANIFEST_MISMATCH' });
  }

  try {
    const pdf = await htmlToPdf(renderDossierHtml(manifest), env);
    if (pdf.byteLength === 0 || pdf.byteLength > MAX_PDF_BYTES) return json(502, { success: false, code: 'PDF_SIZE_INVALID' });
    await env.EVIDENCE_R2.put(keys.pdfKey, pdf, { httpMetadata: { contentType: 'application/pdf' } });
    return json(200, { success: true, pdfKey: keys.pdfKey, bytes: pdf.byteLength });
  } catch (err) {
    const code = (err as { code?: string }).code ?? 'PDF_RENDER_FAILED';
    console.error(JSON.stringify({ event: 'EVIDENCE_PDF_FAILED', code }));
    return json(code === 'BROWSER_NOT_CONFIGURED' ? 503 : 502, { success: false, code });
  }
}

export default {
  fetch: handleRequest
};
