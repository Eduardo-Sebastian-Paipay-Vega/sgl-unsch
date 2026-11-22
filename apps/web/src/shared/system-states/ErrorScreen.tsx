'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  // Evitar open redirect: solo rutas internas que empiezan con /
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    return raw;
  }
  return undefined;
}

export function ErrorScreen({
  code,
  title,
  description,
  traceId,
  returnUrl,
  retryAfterSeconds = 30,
  estimatedReturn,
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

  const safeReturnUrl = sanitizeReturnUrl(returnUrl);
  const loginHref = safeReturnUrl
    ? `/login?returnUrl=${encodeURIComponent(safeReturnUrl)}`
    : '/login';

  const handleDefaultRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  let primaryAction: SystemStateAction | undefined;
  let secondaryAction: SystemStateAction | undefined;

  switch (code) {
    case 400:
      primaryAction = {
        label: 'Revisar y volver',
        onClick: () => router.back()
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
        : { label: 'Volver atrás', onClick: () => router.back() };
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
        label: 'Reintentar ahora',
        onClick: handleDefaultRetry
      };
      secondaryAction = {
        label: 'Volver atrás',
        onClick: () => router.back()
      };
      break;

    case 503:
      primaryAction = {
        label: 'Comprobar disponibilidad',
        onClick: handleDefaultRetry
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
      ariaLive={code === 429 ? 'polite' : undefined}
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
      {code === 503 && estimatedReturn && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700">
          Ventana estimada de retorno: <strong>{estimatedReturn}</strong>
        </div>
      )}
    </SystemStateLayout>
  );
}
