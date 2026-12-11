import { getCloudflareContext } from '@opennextjs/cloudflare';
import { parseLandingMediaManifest, type LandingMediaManifestV2 } from '@sgl-unsch/contracts';

const MANIFEST_PATH = '/api/v1/public/landing-media/manifest.json';
/** El landing nunca espera más que esto: sin manifiesto se pinta con las imágenes empaquetadas. */
const MANIFEST_TIMEOUT_MS = 1500;

interface GatewayBinding {
  fetch(request: Request): Promise<Response>;
}

/** Binding `API_GATEWAY` del Worker web (OpenNext); null fuera de Cloudflare (`next dev`, pruebas). */
function gatewayBinding(): GatewayBinding | null {
  try {
    const env = getCloudflareContext({ async: false }).env as unknown as { API_GATEWAY?: GatewayBinding };
    return env.API_GATEWAY ?? null;
  } catch {
    return null;
  }
}

function devManifestUrl(): string | null {
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (api && /^https?:\/\//i.test(api)) return `${new URL(api).origin}${MANIFEST_PATH}`;
  return process.env.NODE_ENV === 'production' ? null : `http://localhost:3001${MANIFEST_PATH}`;
}

/**
 * Lee en el servidor el manifiesto de imágenes reemplazadas (R2 vía edge-gateway, caché de 30 s), en v1 o v2,
 * y lo devuelve saneado como v2. Cualquier fallo devuelve null y el landing usa sus imágenes por defecto.
 */
export async function fetchLandingMediaManifest(): Promise<LandingMediaManifestV2 | null> {
  try {
    const signal = AbortSignal.timeout(MANIFEST_TIMEOUT_MS);
    const gateway = gatewayBinding();
    let res: Response;
    if (gateway) {
      res = await gateway.fetch(new Request(`https://gateway.internal${MANIFEST_PATH}`, { signal }));
    } else {
      const url = devManifestUrl();
      if (!url) return null;
      res = await fetch(url, { signal, cache: 'no-store' });
    }
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const version = (data as { version?: unknown } | null)?.version;
    return version === 1 || version === 2 ? parseLandingMediaManifest(data) : null;
  } catch {
    return null;
  }
}
