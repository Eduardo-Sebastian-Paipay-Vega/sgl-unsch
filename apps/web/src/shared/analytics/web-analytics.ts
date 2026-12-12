/**
 * Cloudflare Web Analytics (CHG-0011, C-06): métricas del portal público sin cookies ni huella persistente.
 * Está APAGADO por defecto: solo se activa si `NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN` trae el token del sitio
 * (32 caracteres hexadecimales que entrega el panel de Cloudflare). Sin token no se emite ningún `<script>`.
 */
export const WEB_ANALYTICS_BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

const TOKEN_PATTERN = /^[a-f0-9]{32}$/i;

/** Devuelve el token válido o `null` (desactivado). Un valor mal formado se ignora: nunca se inyecta al HTML. */
export function resolveWebAnalyticsToken(raw: string | undefined = process.env.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN): string | null {
  const token = raw?.trim();
  return token && TOKEN_PATTERN.test(token) ? token : null;
}

/** Valor del atributo `data-cf-beacon`; `spa: false` porque el portal público no navega por rutas del cliente. */
export function buildBeaconConfig(token: string): string {
  return JSON.stringify({ token, spa: false });
}
