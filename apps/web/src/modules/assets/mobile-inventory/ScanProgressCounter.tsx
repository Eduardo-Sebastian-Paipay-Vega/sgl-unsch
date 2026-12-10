'use client';

/**
 * CMP-003 — ScanProgressCounter (RF-065). Verificados vs. total de la base local y
 * pendientes de sincronizar; se actualiza inmediatamente tras cada lectura en IndexedDB.
 */
import React from 'react';
import { Card } from 'primereact/card';
import { ProgressBar } from 'primereact/progressbar';
import { Badge } from 'primereact/badge';
import { Skeleton } from 'primereact/skeleton';
import type { LabCounters } from '../adapters/offline-db';

export function ScanProgressCounter({ counters, loading }: { counters: LabCounters | null; loading: boolean }) {
  const pct = counters && counters.total > 0 ? Math.min(100, Math.round((counters.verificados / counters.total) * 100)) : 0;
  return (
    <Card className="!bg-gray-800 !text-accent-ivory !shadow-none border border-gray-700" pt={{ body: { className: 'p-4' }, content: { className: 'p-0' } }}>
      <h2 className="font-heading text-base font-semibold text-accent-ivory">Avance de la ronda</h2>
      {loading || !counters ? (
        <div role="status" aria-label="Calculando avance" className="mt-3 flex flex-col gap-3">
          <Skeleton height="2.5rem" width="60%" />
          <Skeleton height="0.75rem" />
          <Skeleton height="1.5rem" width="40%" />
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          <p className="flex items-baseline gap-2 tabular-nums" aria-live="polite">
            <span className="font-heading text-4xl font-bold text-accent-ivory">{counters.verificados}</span>
            <span className="text-lg text-gray-300">/ {counters.total} bienes verificados</span>
          </p>
          <ProgressBar
            value={pct}
            showValue={false}
            className="h-3"
            aria-label="Porcentaje de bienes verificados"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          />
          <p className="text-sm text-gray-300 tabular-nums">{pct} % de la sala · {counters.lecturas} lecturas en la jornada</p>
          <p className="flex items-center gap-2 text-sm text-accent-ivory">
            <Badge value={counters.pendientes} severity={counters.pendientes > 0 ? 'warning' : 'success'} size="large" aria-hidden="true" />
            <span>{counters.pendientes === 1 ? 'lectura pendiente de sincronizar' : 'lecturas pendientes de sincronizar'}</span>
            <span className="sr-only">: {counters.pendientes}</span>
          </p>
        </div>
      )}
    </Card>
  );
}
