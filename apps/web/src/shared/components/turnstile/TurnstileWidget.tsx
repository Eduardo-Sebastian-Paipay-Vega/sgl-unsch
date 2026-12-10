'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { useTheme } from '@/shared/providers/theme-provider';

interface TurnstileApi {
  render(element: HTMLElement, options: Record<string, unknown>): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export interface TurnstileWidgetProps {
  siteKey: string;
  /** Acción que el backend exige en Siteverify (1–32 caracteres: letras, números, `_` o `-`). */
  action: string;
  onToken: (token: string) => void;
  /** Se invoca cuando el token caduca o el desafío falla; el padre debe descartar el token. */
  onExpire?: () => void;
  className?: string;
}

/**
 * Widget de Cloudflare Turnstile en modo explícito. Cada montaje crea un widget nuevo y lo
 * retira al desmontar: para pedir un token nuevo tras un envío, cambia la `key` del componente.
 */
export function TurnstileWidget({ siteKey, action, onToken, onExpire, className }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // El widget sigue el tema del sistema (no el del navegador); al cambiarlo se vuelve a renderizar.
  const { resolvedTheme, mounted } = useTheme();

  // Callbacks estables para no volver a renderizar el widget en cada render del padre.
  const onTokenRef = useRef(onToken);
  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onTokenRef.current = onToken;
    onExpireRef.current = onExpire;
  }, [onToken, onExpire]);

  const markReady = useCallback(() => setScriptReady(true), []);

  useEffect(() => {
    const api = window.turnstile;
    const container = containerRef.current;
    if (!mounted || !scriptReady || !api || !container || widgetIdRef.current) return;
    widgetIdRef.current = api.render(container, {
      sitekey: siteKey,
      action,
      language: 'es',
      theme: resolvedTheme,
      size: 'flexible',
      callback: (token: string) => {
        setFailed(false);
        onTokenRef.current(token);
      },
      'expired-callback': () => onExpireRef.current?.(),
      'error-callback': () => {
        setFailed(true);
        onExpireRef.current?.();
      }
    });
    return () => {
      if (widgetIdRef.current) window.turnstile?.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    };
  }, [mounted, scriptReady, siteKey, action, resolvedTheme]);

  return (
    <div className={className}>
      <Script src={SCRIPT_SRC} strategy="afterInteractive" onReady={markReady} onError={() => setFailed(true)} />
      <div ref={containerRef} className="min-h-[65px]" />
      {failed && (
        <p role="alert" className="m-0 mt-1 text-xs font-medium text-utility-error">
          No se pudo completar la verificación de seguridad. Recarga la página o revisa tu conexión.
        </p>
      )}
    </div>
  );
}
