'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button } from 'primereact/button';
import { WifiOff, RefreshCw } from 'lucide-react';
import { SystemStateLayout } from './SystemStateLayout';
import {
  emitNetworkStatus,
  subscribeNetworkError
} from './system-state-bus';

export interface OfflineIndicatorProps {
  /**
   * Si es true, muestra una pantalla completa bloqueante en lugar de banner.
   */
  fullScreen?: boolean;
  /**
   * Indica si la vista actual tiene datos en caché disponibles en modo lectura.
   */
  cachedMode?: boolean;
  /**
   * Fuerza la visualización (útil para la ruta dedicada /offline o pruebas).
   */
  forceVisible?: boolean;
}

export function OfflineIndicator({
  fullScreen = false,
  cachedMode = false,
  forceVisible = false
}: OfflineIndicatorProps) {
  const [isOffline, setIsOffline] = useState(forceVisible);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (forceVisible) {
      setIsOffline(true);
      return;
    }

    if (typeof window === 'undefined') return;

    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);

    setIsOffline(!window.navigator.onLine);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    const unsubscribe = subscribeNetworkError((offline) => {
      setIsOffline(offline);
    });

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      unsubscribe();
    };
  }, [forceVisible]);

  const handleRetryConnection = useCallback(async () => {
    setChecking(true);
    try {
      const response = await fetch('/api/health', {
        method: 'GET',
        cache: 'no-store'
      });
      if (response.ok) {
        emitNetworkStatus(false);
        setIsOffline(false);
      }
    } catch {
      emitNetworkStatus(true);
      setIsOffline(true);
    } finally {
      setChecking(false);
    }
  }, []);

  if (!isOffline) return null;

  if (fullScreen) {
    return (
      <SystemStateLayout
        role="status"
        ariaLive="assertive"
        autoFocus
        illustration="offline"
        badgeText="Sin conexión"
        badgeSeverity="danger"
        title="Sin conexión a internet"
        description={
          cachedMode
            ? 'Mostrando datos guardados en caché en modo lectura. Algunas acciones estarán disponibles al recuperar la señal.'
            : 'Verifica tu conexión de red o Wi-Fi institucional y vuelve a intentarlo.'
        }
        primaryAction={{
          label: checking ? 'Comprobando…' : 'Reintentar conexión',
          loading: checking,
          onClick: handleRetryConnection
        }}
        secondaryAction={{
          label: 'Ir al inicio',
          href: '/'
        }}
      />
    );
  }

  return (
    <div
      role="status"
      aria-live="assertive"
      className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-4 z-50 max-w-md bg-zinc-900 text-zinc-50 border border-zinc-700 rounded-xl shadow-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3"
    >
      <div className="flex items-start gap-2.5 flex-1">
        <WifiOff
          className="w-5 h-5 text-brand-status-warning shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="text-xs leading-relaxed">
          <p className="font-semibold text-zinc-50">Sin conexión a internet</p>
          <p className="text-zinc-300">
            {cachedMode
              ? 'Mostrando datos guardados en caché. Se sincronizará al reconectar.'
              : 'Comprueba tu red para continuar operando con normalidad.'}
          </p>
        </div>
      </div>

      <Button
        type="button"
        label={checking ? 'Probando…' : 'Reintentar'}
        icon={<RefreshCw className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />}
        loading={checking}
        size="small"
        severity="warning"
        onClick={handleRetryConnection}
        className="shrink-0 min-h-[44px] text-xs font-semibold px-3 py-1.5 rounded-lg"
      />
    </div>
  );
}
