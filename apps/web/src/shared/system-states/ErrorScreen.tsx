'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { SystemStateLayout } from './SystemStateLayout';
import type {
  IllustrationKind,
  SystemErrorCode,
  SystemStateAction
} from './types';

export interface ErrorScreenProps {
  code: SystemErrorCode;
  title?: string;
  description?: string;
  traceId?: string;
  returnUrl?: string;
  retryAfterSeconds?: number;
  estimatedReturn?: string;
  healthEndpoint?: string;
  previewMode?: boolean;
  onRetry?: () => void;
  onRequestAccess?: () => void;
}

interface ErrorPreset {
  badgeText: string;
  badgeSeverity: 'warning' | 'danger' | 'info' | 'secondary';
  title: string;
  description: string;
}

const ERROR_PRESETS: Record<SystemErrorCode, ErrorPreset> = {
  400: {
    badgeText: 'Error 400 · Solicitud inválida',
    badgeSeverity: 'warning',
    title: 'No pudimos procesar la solicitud',
    description:
      'Algunos datos enviados no son válidos o están incompletos. Revisa los parámetros e intenta nuevamente.'
  },
  401: {
    badgeText: 'Error 401 · Sesión expirada',
    badgeSeverity: 'warning',
    title: 'Tu sesión ha expirado',
    description:
      'Inicia sesión nuevamente para continuar donde lo dejaste de forma segura.'
  },
  403: {
    badgeText: 'Error 403 · Acceso restringido',
    badgeSeverity: 'danger',
    title: 'No tienes permisos para acceder a esta sección',
    description:
      'Tu sesión sigue activa, pero tu rol institucional actual no cuenta con autorización para este recurso.'
  },
  404: {
    badgeText: 'Error 404 · No encontrado',
    badgeSeverity: 'secondary',
    title: 'No encontramos la página o el recurso que buscas',
    description:
      'Es posible que el enlace haya cambiado, que la dirección contenga un error o que el registro ya no exista.'
  },
  429: {
    badgeText: 'Error 429 · Límite de solicitudes',
    badgeSeverity: 'warning',
    title: 'Has realizado demasiadas solicitudes',
    description:
      'Por seguridad y estabilidad del servicio, espera unos segundos antes de volver a intentarlo.'
  },
  500: {
    badgeText: 'Error 500 · Error del servidor',
    badgeSeverity: 'danger',
    title: 'Ocurrió un problema inesperado en el servidor',
    description:
      'Nuestro equipo puede revisar el incidente si compartes el código de referencia. Intenta recargar en unos momentos.'
  },
  502: {
    badgeText: 'Error 502 · Puerta de enlace',
    badgeSeverity: 'danger',
    title: 'El servicio no respondió a tiempo',
    description:
      'Detectamos una interrupción temporal de comunicación con el servidor. Puedes reintentar en unos segundos.'
  },
  503: {
    badgeText: 'Error 503 · Mantenimiento',
    badgeSeverity: 'info',
    title: 'Estamos realizando mejoras programadas',
    description:
      'El sistema se encuentra temporalmente fuera de línea por mantenimiento institucional. Volveremos pronto.'
  },
  504: {
    badgeText: 'Error 504 · Tiempo de espera agotado',
    badgeSeverity: 'warning',
    title: 'El servidor tardó demasiado en responder',
    description:
      'La operación excedió el tiempo máximo de espera. Es posible que sea temporal; intenta nuevamente.'
  }
};

function sanitizeReturnUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  // Evitar open redirect: solo rutas internas que empiezan con / y no //
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    return raw;
  }
  return undefined;
}

function formatProbeTime(): string {
  return new Date().toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

export function ErrorScreen({
  code,
  title,
  description,
  traceId,
  returnUrl,
  retryAfterSeconds = 30,
  estimatedReturn,
  healthEndpoint = '/api/health',
  previewMode = false,
  onRetry,
  onRequestAccess
}: ErrorScreenProps) {
  const router = useRouter();
  const preset = ERROR_PRESETS[code];

  const initialCooldown =
    code === 429 && Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
      ? Math.ceil(retryAfterSeconds)
      : 0;
  const [remainingSeconds, setRemainingSeconds] = useState(initialCooldown);

  // 502 / 504 exponential backoff states
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [backoffSeconds, setBackoffSeconds] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const [gatewayFeedback, setGatewayFeedback] = useState<string | null>(null);

  // 503 health probe & optional auto-poll states
  const [isProbing, setIsProbing] = useState(false);
  const [probeBanner, setProbeBanner] = useState<string | null>(null);
  const [autoPollEnabled, setAutoPollEnabled] = useState(false);
  const [autoPollSeconds, setAutoPollSeconds] = useState(30);

  useEffect(() => {
    setRemainingSeconds(initialCooldown);
  }, [initialCooldown]);

  useEffect(() => {
    if (code !== 429 || remainingSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [code, remainingSeconds]);

  useEffect(() => {
    if ((code !== 502 && code !== 504) || backoffSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setBackoffSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [code, backoffSeconds]);

  const safeReturnUrl = sanitizeReturnUrl(returnUrl);
  const loginHref = safeReturnUrl
    ? `/login?returnUrl=${encodeURIComponent(safeReturnUrl)}`
    : '/login';

  const handleDefaultRetry = () => {
    if (onRetry) {
      onRetry();
    } else if (!previewMode) {
      window.location.reload();
    }
  };

  const handleGatewayRetry = async () => {
    if (isRetrying || backoffSeconds > 0) return;

    if (onRetry) {
      const nextAttempt = retryAttempt + 1;
      const cooldown = Math.min(30, 2 ** nextAttempt);
      setRetryAttempt(nextAttempt);
      setBackoffSeconds(cooldown);
      setGatewayFeedback(
        `Reintento #${nextAttempt} ejecutado. Próximo intento disponible en ${cooldown}s.`
      );
      onRetry();
      return;
    }

    setIsRetrying(true);
    try {
      const response = await fetch(healthEndpoint, {
        method: 'GET',
        cache: 'no-store'
      });
      if (response.ok && !previewMode) {
        router.push(safeReturnUrl ?? '/');
        return;
      }
      const nextAttempt = retryAttempt + 1;
      const cooldown = Math.min(30, 2 ** nextAttempt);
      setRetryAttempt(nextAttempt);
      setBackoffSeconds(cooldown);
      setGatewayFeedback(
        previewMode && response.ok
          ? `Simulación: servicio respondió OK, espera exponencial de ${cooldown}s aplicada.`
          : `Servicio aún no disponible (intento #${nextAttempt}). Espera ${cooldown}s para reintentar.`
      );
    } catch {
      const nextAttempt = retryAttempt + 1;
      const cooldown = Math.min(30, 2 ** nextAttempt);
      setRetryAttempt(nextAttempt);
      setBackoffSeconds(cooldown);
      setGatewayFeedback(
        `No se pudo contactar al servidor (intento #${nextAttempt}). Espera ${cooldown}s para reintentar.`
      );
    } finally {
      setIsRetrying(false);
    }
  };

  const runHealthProbe = useCallback(async () => {
    if (isProbing) return;
    setIsProbing(true);
    const checkedAt = formatProbeTime();

    try {
      const response = await fetch(healthEndpoint, {
        method: 'GET',
        cache: 'no-store'
      });
      let status: string | undefined;
      try {
        const data = (await response.json()) as { status?: string };
        status = data?.status;
      } catch {
        status = undefined;
      }

      if (response.ok && status === 'ok') {
        if (!previewMode) {
          if (onRetry) {
            onRetry();
          } else {
            router.push(safeReturnUrl ?? '/');
          }
          return;
        }
        setProbeBanner(
          `[${checkedAt}] Sondeo completado: servicio operativo (modo vista previa).`
        );
      } else {
        setProbeBanner(
          `[${checkedAt}] El sistema continúa en mantenimiento. Intenta nuevamente en unos minutos.`
        );
      }
    } catch {
      setProbeBanner(
        `[${checkedAt}] No fue posible comprobar la disponibilidad. Reintenta en unos momentos.`
      );
    } finally {
      setIsProbing(false);
    }
  }, [healthEndpoint, isProbing, onRetry, previewMode, router, safeReturnUrl]);

  useEffect(() => {
    if (code !== 503 || !autoPollEnabled) return;
    const timer = window.setInterval(() => {
      setAutoPollSeconds((prev) => {
        if (prev <= 1) {
          void runHealthProbe();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [autoPollEnabled, code, runHealthProbe]);

  let primaryAction: SystemStateAction | undefined;
  let secondaryAction: SystemStateAction | undefined;

  switch (code) {
    case 400:
      primaryAction = {
        label: 'Revisar y volver',
        onClick: () => {
          if (safeReturnUrl) {
            router.push(safeReturnUrl);
          } else {
            router.back();
          }
        }
      };
      secondaryAction = { label: 'Ir al inicio', href: '/' };
      break;

    case 401:
      primaryAction = { label: 'Iniciar sesión', href: loginHref };
      secondaryAction = { label: 'Ir al inicio', href: '/' };
      break;

    case 403:
      // Regla inquebrantable: 403 NO cierra sesión.
      primaryAction = { label: 'Volver al inicio', href: '/' };
      secondaryAction = onRequestAccess
        ? { label: 'Solicitar acceso', onClick: onRequestAccess }
        : {
            label: 'Volver atrás',
            onClick: () => {
              if (safeReturnUrl) {
                router.push(safeReturnUrl);
              } else {
                router.back();
              }
            }
          };
      break;

    case 404:
      primaryAction = { label: 'Ir al inicio', href: '/' };
      secondaryAction = {
        label: 'Volver atrás',
        onClick: () => router.back()
      };
      break;

    case 429:
      primaryAction = {
        label:
          remainingSeconds > 0
            ? `Reintentar en ${remainingSeconds}s`
            : 'Reintentar ahora',
        disabled: remainingSeconds > 0,
        onClick: handleDefaultRetry
      };
      secondaryAction = { label: 'Ir al inicio', href: '/' };
      break;

    case 500:
      primaryAction = { label: 'Reintentar', onClick: handleDefaultRetry };
      secondaryAction = { label: 'Volver al inicio', href: '/' };
      break;

    case 502:
    case 504:
      primaryAction = {
        label:
          backoffSeconds > 0
            ? `Reintentar en ${backoffSeconds}s`
            : 'Reintentar ahora',
        disabled: backoffSeconds > 0 || isRetrying,
        loading: isRetrying,
        onClick: () => {
          void handleGatewayRetry();
        }
      };
      secondaryAction = {
        label: 'Volver atrás',
        onClick: () => {
          if (safeReturnUrl) {
            router.push(safeReturnUrl);
          } else {
            router.back();
          }
        }
      };
      break;

    case 503:
      primaryAction = {
        label: 'Comprobar disponibilidad',
        loading: isProbing,
        disabled: isProbing,
        onClick: () => {
          void runHealthProbe();
        }
      };
      secondaryAction = { label: 'Ir al inicio', href: '/' };
      break;
  }

  const computedDescription =
    description ??
    (code === 429 && remainingSeconds > 0
      ? `Has realizado demasiadas solicitudes. Podrás reintentar nuevamente en ${remainingSeconds} segundos.`
      : preset.description);

  return (
    <SystemStateLayout
      role="alert"
      ariaLive={code === 429 || code === 502 || code === 504 ? 'polite' : undefined}
      autoFocus
      illustration={String(code) as IllustrationKind}
      badgeText={preset.badgeText}
      badgeSeverity={preset.badgeSeverity}
      title={title ?? preset.title}
      description={computedDescription}
      traceId={code >= 500 ? traceId : undefined}
      primaryAction={primaryAction}
      secondaryAction={secondaryAction}
    >
      {code === 429 && remainingSeconds > 0 && (
        <div
          aria-live="polite"
          className="bg-muted border border-border rounded-xl px-4 py-3 text-xs text-muted-foreground tabular-nums"
        >
          Tiempo restante de espera: <strong className="text-foreground">{remainingSeconds}s</strong>
        </div>
      )}

      {(code === 502 || code === 504) && gatewayFeedback && (
        <div
          role="status"
          aria-live="polite"
          className="bg-muted border border-border rounded-xl px-4 py-3 text-xs text-foreground tabular-nums"
        >
          {gatewayFeedback}
        </div>
      )}

      {code === 503 && (
        <div className="space-y-3">
          {estimatedReturn && (
            <div className="bg-muted border border-border rounded-xl px-4 py-3 text-xs text-foreground">
              Ventana estimada de retorno: <strong>{estimatedReturn}</strong>
            </div>
          )}

          {probeBanner && (
            <div
              role="status"
              aria-live="polite"
              className="bg-muted border border-border rounded-xl px-4 py-3 text-xs text-foreground tabular-nums"
            >
              {probeBanner}
            </div>
          )}

          <div className="flex flex-col items-center gap-2">
            <Button
              type="button"
              size="small"
              outlined
              severity="secondary"
              label={
                autoPollEnabled
                  ? `Pausar sondeo automático (${autoPollSeconds}s)`
                  : 'Activar sondeo automático (30s)'
              }
              onClick={() => {
                setAutoPollEnabled((prev) => {
                  const next = !prev;
                  if (next) setAutoPollSeconds(30);
                  return next;
                });
              }}
              className="min-h-[44px] text-xs font-semibold tabular-nums rounded-lg"
            />
          </div>
        </div>
      )}
    </SystemStateLayout>
  );
}
