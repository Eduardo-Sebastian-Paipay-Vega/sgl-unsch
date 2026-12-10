import { ForbiddenException, Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { APP_CONFIG } from '../../../config/config.module';
import type { AppConfig } from '../../../config/env.schema';

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const MAX_TOKEN_LENGTH = 2048;

interface SiteverifyResult {
  success?: boolean;
  action?: string;
  hostname?: string;
  'error-codes'?: string[];
}

/**
 * Verificación servidor-a-servidor de Cloudflare Turnstile (Siteverify).
 *
 * - Sin `TURNSTILE_SECRET` fuera de producción, la verificación se omite (desarrollo local).
 * - En producción, o siempre que exista el secreto, falla cerrado: sin token, sin hostnames
 *   autorizados o sin respuesta de Cloudflare, el login no llega a revisar credenciales.
 * - `TURNSTILE_HOSTNAMES` admite nombres exactos (`staging.paipay.org`) y comodines de un nivel
 *   para los subdominios por carrera (`*.paipay.org` acepta `sistemas.paipay.org`, no `paipay.org`).
 */
@Injectable()
export class TurnstileVerifierService {
  private readonly logger = new Logger(TurnstileVerifierService.name);

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  isEnabled(): boolean {
    return this.config.NODE_ENV === 'production' || Boolean(this.config.TURNSTILE_SECRET);
  }

  async verify(token: string | undefined, expectedAction: string, remoteIp?: string | null): Promise<void> {
    if (!this.isEnabled()) return;

    const secret = this.config.TURNSTILE_SECRET;
    const allowed = this.allowedHostnames();
    if (!secret || allowed.length === 0) {
      this.logger.error('Turnstile requerido pero TURNSTILE_SECRET o TURNSTILE_HOSTNAMES no están configurados');
      throw new ServiceUnavailableException('Verificación de seguridad no configurada');
    }
    if (typeof token !== 'string' || token.length === 0 || token.length > MAX_TOKEN_LENGTH) {
      throw new ForbiddenException('Verificación de seguridad requerida');
    }

    let result: SiteverifyResult;
    try {
      const body = new URLSearchParams({ secret, response: token });
      if (remoteIp) body.set('remoteip', remoteIp);
      const response = await fetch(SITEVERIFY_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body,
        signal: AbortSignal.timeout(10_000)
      });
      if (!response.ok) throw new Error(`siteverify ${response.status}`);
      result = (await response.json()) as SiteverifyResult;
    } catch (error) {
      this.logger.warn(`Siteverify no disponible: ${error instanceof Error ? error.message : String(error)}`);
      throw new ServiceUnavailableException('No se pudo verificar la seguridad. Intenta nuevamente.');
    }

    const hostname = result.hostname?.toLowerCase();
    if (!result.success || result.action !== expectedAction || !hostname || !this.hostnameAllowed(hostname, allowed)) {
      this.logger.warn(
        `Turnstile rechazado: success=${String(result.success)} action=${result.action ?? '-'} hostname=${hostname ?? '-'} errores=${(result['error-codes'] ?? []).join(',')}`
      );
      throw new ForbiddenException('Verificación de seguridad inválida. Vuelve a intentarlo.');
    }
  }

  private allowedHostnames(): string[] {
    return (this.config.TURNSTILE_HOSTNAMES ?? '')
      .split(',')
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean);
  }

  private hostnameAllowed(hostname: string, allowed: string[]): boolean {
    return allowed.some((entry) => {
      if (!entry.startsWith('*.')) return entry === hostname;
      const suffix = entry.slice(1); // ".paipay.org"
      if (!hostname.endsWith(suffix)) return false;
      const label = hostname.slice(0, -suffix.length);
      return label.length > 0 && !label.includes('.');
    });
  }
}
