import { WEB_ANALYTICS_BEACON_SRC, buildBeaconConfig, resolveWebAnalyticsToken } from './web-analytics';

/**
 * Beacon de Cloudflare Web Analytics para el portal público. No renderiza nada si la variable de entorno
 * no está definida. Sin cookies ni almacenamiento local. Si se añade una CSP, requiere
 * `script-src https://static.cloudflareinsights.com` y `connect-src https://cloudflareinsights.com`.
 */
export function WebAnalyticsBeacon({ token = resolveWebAnalyticsToken() }: Readonly<{ token?: string | null }>) {
  if (!token) return null;
  return <script defer src={WEB_ANALYTICS_BEACON_SRC} data-cf-beacon={buildBeaconConfig(token)} />;
}
