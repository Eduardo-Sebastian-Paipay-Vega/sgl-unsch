'use client';

/**
 * CMP-005 — OfflineSyncActionDock (RF-065). Dock inferior fijo con UNA acción primaria
 * de 56 px «Sincronizar lote con servidor». Deshabilitado sin red o sin pendientes
 * (con explicación visible), `loading={isSyncing}` y `aria-busy` durante el envío.
 */
import React from 'react';
import { Button } from 'primereact/button';
import { ProgressBar } from 'primereact/progressbar';
import { RefreshCcw } from 'lucide-react';

export function OfflineSyncActionDock({
  pendientes,
  online,
  isSyncing,
  progress,
  onSync,
  blockedReason
}: {
  pendientes: number;
  online: boolean;
  isSyncing: boolean;
  /** 0–100 durante la sincronización por lotes. */
  progress: number;
  onSync: () => void;
  /** Motivo adicional de bloqueo (p. ej. IndexedDB no disponible). */
  blockedReason?: string | null;
}) {
  const reason = blockedReason
    ? blockedReason
    : !online
      ? 'Sin conexión: las lecturas quedan guardadas en el dispositivo hasta recuperar la red.'
      : pendientes === 0
        ? 'No hay lecturas pendientes de sincronizar.'
        : null;
  const disabled = isSyncing || reason !== null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-700 bg-gray-900 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2" aria-busy={isSyncing}>
        {isSyncing ? (
          <ProgressBar
            value={progress}
            showValue={false}
            className="h-2"
            aria-label="Progreso de sincronización"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        ) : null}
        <Button
          type="button"
          label={isSyncing ? `Sincronizando… ${progress} %` : `Sincronizar lote con servidor${pendientes > 0 ? ` (${pendientes})` : ''}`}
          icon={<RefreshCcw className="mr-2 h-5 w-5" aria-hidden="true" />}
          onClick={onSync}
          loading={isSyncing}
          disabled={disabled}
          aria-describedby={reason ? 'sync-dock-reason' : undefined}
          className="h-14 w-full text-base font-semibold"
        />
        {reason && !isSyncing ? (
          <p id="sync-dock-reason" className="text-center text-sm text-gray-300" role="status">
            {reason}
          </p>
        ) : null}
      </div>
    </div>
  );
}
