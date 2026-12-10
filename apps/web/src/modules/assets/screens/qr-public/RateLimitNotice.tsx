'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-002 · `/qr/[codigo]` · RF-047, RF-059 · CMP-005 RateLimitAndFeedback (429)
 * `Message severity="warn"` con cuenta regresiva (`Retry-After`, 60 req/min por IP,
 * RN-ACT-34) y botón "Reintentar" deshabilitado hasta llegar a 0 s. El conteo visual
 * es `aria-hidden`; la región `aria-live` anuncia solo el inicio y el desbloqueo.
 */
import React from 'react';
import { Message } from 'primereact/message';
import { Button } from 'primereact/button';
import { useCountdown } from '../../lib/hooks';
import { RATE_LIMIT_PER_MINUTE } from '../../adapters/qr-public.adapter';

export interface RateLimitNoticeProps {
  /** Epoch (ms) a partir del cual se permite reintentar. */
  retryAt: number;
  onRetry?: () => void;
  retryLabel?: string;
  traceId?: string;
}

export function RateLimitNotice({ retryAt, onRetry, retryLabel = 'Reintentar', traceId }: RateLimitNoticeProps) {
  const seconds = useCountdown(retryAt);
  const bloqueado = seconds > 0;

  return (
    <Message
      severity="warn"
      className="w-full justify-start"
      content={
        <div className="flex w-full flex-col gap-4">
          <div className="flex items-start gap-2">
            <PrimeIcon name="pi-clock" className="w-4 h-4 mt-1" />
            <div className="min-w-0">
              <p className="font-semibold">Demasiadas consultas (Error 429)</p>
              <p className="text-sm">
                Se superó el límite de {RATE_LIMIT_PER_MINUTE} consultas por minuto desde esta red.{' '}
                <span aria-hidden="true">
                  {bloqueado ? (
                    <>
                      Podrás reintentar en <strong className="tabular-nums">{seconds} s</strong>.
                    </>
                  ) : (
                    <strong>Ya puedes reintentar.</strong>
                  )}
                </span>
              </p>
              <p className="sr-only" role="status" aria-live="polite">
                {bloqueado ? 'Límite de consultas alcanzado. Espera antes de reintentar.' : 'Ya puedes reintentar.'}
              </p>
              {traceId && <p className="mt-1 font-mono text-xs">traceId: {traceId}</p>}
            </div>
          </div>
          {onRetry && (
            <div>
              <Button
                type="button"
                label={bloqueado ? `${retryLabel} (${seconds} s)` : retryLabel}
                icon={primeIcon('pi pi-refresh')}
                severity="warning"
                outlined
                disabled={bloqueado}
                onClick={onRetry}
                className="min-h-12 w-full text-base sm:w-auto"
              />
            </div>
          )}
        </div>
      }
    />
  );
}
