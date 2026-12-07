'use client';

import React, { useEffect, useState } from 'react';
import { SystemStateLayout } from './SystemStateLayout';
import {
  CURRENT_APP_VERSION,
  isVersionOutdated,
  subscribeForceUpdate,
  type ForceUpdateEvent
} from './system-state-bus';

export interface ForceUpdateGateProps {
  /**
   * Versión mínima opcional inyectada desde entorno o configuración.
   */
  minVersion?: string;
}

export function ForceUpdateGate({ minVersion }: ForceUpdateGateProps) {
  const [updateEvent, setUpdateEvent] = useState<ForceUpdateEvent | null>(() => {
    if (minVersion && isVersionOutdated(CURRENT_APP_VERSION, minVersion)) {
      return {
        currentVersion: CURRENT_APP_VERSION,
        requiredVersion: minVersion
      };
    }
    return null;
  });

  useEffect(() => {
    return subscribeForceUpdate((event) => {
      if (isVersionOutdated(event.currentVersion, event.requiredVersion)) {
        setUpdateEvent(event);
      }
    });
  }, []);

  if (!updateEvent) return null;

  const handleForceReload = () => {
    if (typeof window === 'undefined') return;
    if (typeof window.caches !== 'undefined') {
      void window.caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => window.caches.delete(k))))
        .finally(() => window.location.reload());
      return;
    }
    window.location.reload();
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label="Actualización obligatoria del sistema"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-xs overflow-y-auto p-4"
    >
      <SystemStateLayout
        compact
        autoFocus
        role="alertdialog"
        illustration="force-update"
        badgeText="Actualización requerida"
        badgeSeverity="warning"
        title="Actualización obligatoria disponible"
        description="Hay una nueva versión necesaria para seguir usando el sistema de forma segura y compatible con el servidor."
        primaryAction={{
          label: 'Actualizar ahora',
          onClick: handleForceReload
        }}
      >
        <div className="bg-muted border border-border rounded-xl px-4 py-3 text-xs text-muted-foreground flex items-center justify-between gap-2">
          <span>
            Versión actual: <strong className="font-mono text-foreground">{updateEvent.currentVersion}</strong>
          </span>
          <span>
            Requerida: <strong className="font-mono text-brand-primary">{updateEvent.requiredVersion}</strong>
          </span>
        </div>
      </SystemStateLayout>
    </div>
  );
}
