'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-002 · `/qr/[codigo]` · Ficha pública segura QR + reporte guiado de fallas
 * RF-047 (CU-ACT-47), RF-059 (CU-MNT-59) · superficie `public` (sin sesión).
 *
 * Orquesta CMP-001 PublicAssetBanner, CMP-002 PublicSpecsList, CMP-003 ReportIncidentCTA
 * y CMP-005 RateLimitAndFeedback (5 estados):
 *  - Ideal: ficha + CTA "Inicia sesión para reportar". El reporte anónimo se retiró
 *    (P-02, PD-R07): se reporta con sesión vía `POST /incidencias/reporte-guiado`.
 *  - Loading: Skeleton fiel (solo si la carga supera ~300 ms).
 *  - Empty: 404 ilustrado "Código QR o bien patrimonial no encontrado o inactivo".
 *  - Error: 429 con cuenta regresiva y Reintentar bloqueado hasta 0 s; red/5xx con
 *    Message + Reintentar + Toast sticky con traceId.
 *  - Overflow: `truncate` + Tooltip táctil en valores largos.
 * Datos solo vía `qrPublicAdapter` (proyección cerrada de `FichaPublicaActivoDTO`).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Toast } from 'primereact/toast';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { EmptyState } from '@/shared/components/empty-state';
import { isAdapterError } from '../../adapters/adapter-core';
import { qrPublicAdapter, type FichaPublicaActivoDTO } from '../../adapters/qr-public.adapter';
import { PublicAssetBanner } from './PublicAssetBanner';
import { PublicSpecsList } from './PublicSpecsList';
import { QrFichaSkeleton } from './QrFichaSkeleton';
import { RateLimitNotice } from './RateLimitNotice';
import { useDelayedFlag, useMediaQuery } from './qr-public.utils';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'ready'; ficha: FichaPublicaActivoDTO }
  | { kind: 'not-found' }
  | { kind: 'rate-limited'; retryAt: number; traceId: string }
  | { kind: 'error'; status: number; message: string; traceId: string };

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function QrPublicScreen() {
  const params = useParams<{ codigo: string }>();
  const router = useRouter();
  const token = safeDecode(params?.codigo ?? '');
  const toast = useRef<Toast>(null);
  const ctaWrapRef = useRef<HTMLDivElement>(null);
  const isDesktop = useMediaQuery('(min-width: 768px)');

  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [reload, setReload] = useState(0);
  const showSkeleton = useDelayedFlag(state.kind === 'loading', 300);

  useEffect(() => {
    const controller = new AbortController();
    setState({ kind: 'loading' });
    qrPublicAdapter
      .obtenerFicha(token, { signal: controller.signal })
      .then((ficha) => {
        if (!controller.signal.aborted) setState({ kind: 'ready', ficha });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (isAdapterError(err) && err.status === 404) {
          setState({ kind: 'not-found' });
          return;
        }
        if (isAdapterError(err) && err.status === 429) {
          setState({
            kind: 'rate-limited',
            retryAt: Date.now() + (err.retryAfterSeconds ?? 60) * 1000,
            traceId: err.traceId
          });
          return;
        }
        const status = isAdapterError(err) ? err.status : 0;
        const message = err instanceof Error ? err.message : 'No se pudo cargar la ficha pública.';
        const traceId = isAdapterError(err) ? err.traceId : 'sin-trace';
        setState({ kind: 'error', status, message, traceId });
        toast.current?.show({
          severity: 'error',
          summary: status === 0 ? 'Sin conexión' : `Error ${status}`,
          detail: `${message} traceId: ${traceId}`,
          sticky: true
        });
      });
    return () => controller.abort();
  }, [token, reload]);

  const retry = useCallback(() => {
    toast.current?.clear();
    setReload((n) => n + 1);
  }, []);

  const irALogin = useCallback(
    (codigoInstitucional: string) => {
      const returnUrl = `/incidencias?activo=${encodeURIComponent(codigoInstitucional)}`;
      router.push(`/login?returnUrl=${encodeURIComponent(returnUrl)}`);
    },
    [router]
  );

  return (
    <>
      <Toast ref={toast} position={isDesktop ? 'top-right' : 'top-center'} />
      <ConfirmDialog breakpoints={{ '640px': '92vw' }} />

      <div aria-live="polite" aria-busy={state.kind === 'loading'}>
        {state.kind === 'loading' && <QrFichaSkeleton visible={showSkeleton} />}

        {state.kind === 'not-found' && (
          <div className="rounded-brand border border-border bg-card p-4 shadow-card">
            <EmptyState
              variant="no-results"
              title="Código QR o bien patrimonial no encontrado o inactivo"
              description="Verifica que la etiqueta física del equipo no esté dañada ni despegada y vuelve a escanearla. Si el problema continúa, informa al personal del laboratorio."
              actionLabel="Volver a intentar"
              onAction={retry}
            />
          </div>
        )}

        {state.kind === 'rate-limited' && (
          <RateLimitNotice retryAt={state.retryAt} traceId={state.traceId} onRetry={retry} />
        )}

        {state.kind === 'error' && (
          <Message
            severity="error"
            className="w-full justify-start"
            content={
              <div className="flex w-full flex-col gap-4" role="alert">
                <div className="flex items-start gap-2">
                  <PrimeIcon name="pi-times-circle" className="w-4 h-4 mt-1" />
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {state.status === 0 ? 'Sin conexión con el servidor' : `Error ${state.status}`}: no se pudo cargar la ficha
                    </p>
                    <p className="text-sm">{state.message}</p>
                    <p className="mt-1 font-mono text-xs">traceId: {state.traceId}</p>
                  </div>
                </div>
                <div>
                  <Button
                    type="button"
                    label="Reintentar"
                    icon={primeIcon('pi pi-refresh')}
                    severity="danger"
                    outlined
                    onClick={retry}
                    className="min-h-12 w-full text-base sm:w-auto"
                  />
                </div>
              </div>
            }
          />
        )}

        {state.kind === 'ready' && (
          <div className="flex flex-col gap-6">
            <PublicAssetBanner ficha={state.ficha} />
            <PublicSpecsList ficha={state.ficha} />

            {/* CMP-003 ReportIncidentCTA — único botón primario; bloqueado si DE_BAJA (INV-ACT-01). */}
            <section aria-labelledby="qr-cta-titulo" className="flex flex-col gap-2">
              <h2 id="qr-cta-titulo" className="sr-only">
                Reportar una falla de este bien
              </h2>
              <div ref={ctaWrapRef}>
                <Button
                  type="button"
                  label="Inicia sesión para reportar"
                  icon={primeIcon('pi pi-sign-in')}
                  size="large"
                  aria-label={`Iniciar sesión para reportar una falla del activo ${state.ficha.codigo_institucional}`}
                  aria-describedby="qr-cta-ayuda"
                  disabled={state.ficha.situacion_patrimonial === 'DE_BAJA'}
                  onClick={() => irALogin(state.ficha.codigo_institucional)}
                  className="min-h-12 w-full justify-center text-base sm:w-auto sm:min-w-[240px]"
                />
              </div>
              {state.ficha.situacion_patrimonial === 'DE_BAJA' ? (
                <p id="qr-cta-ayuda" className="flex items-start gap-2 text-sm text-muted-foreground">
                  <PrimeIcon name="pi-ban" className="w-4 h-4 mt-1" />
                  Este bien está dado de baja y ya no admite reportes de incidencias. Consulta al personal del laboratorio.
                </p>
              ) : (
                <p id="qr-cta-ayuda" className="text-sm text-muted-foreground">
                  El reporte de fallas lo registra el personal del laboratorio con su cuenta institucional.
                </p>
              )}
            </section>

          </div>
        )}
      </div>
    </>
  );
}
