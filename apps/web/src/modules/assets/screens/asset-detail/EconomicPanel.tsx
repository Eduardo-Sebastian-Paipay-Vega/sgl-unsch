'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-009 · CMP-007 MaintenanceAndEconPanel — bloque económico (RF-057, RF-064; Release 2).
 * Depreciación lineal con montos `formatMoney` alineados a la derecha y `tabular-nums`.
 */
import React from 'react';
import { Card } from 'primereact/card';
import { ProgressBar } from 'primereact/progressbar';
import { Tag } from 'primereact/tag';
import type { DepreciacionDTO } from '../../adapters/assets.adapter';
import { formatMoney } from '../../lib/files';

export function EconomicPanel({ dep }: { dep: DepreciacionDTO }) {
  const pct = dep.valor_adquisicion > 0 ? Math.min(100, Math.round((dep.depreciacion_acumulada / dep.valor_adquisicion) * 100)) : 0;
  const filas: { label: string; value: string; strong?: boolean }[] = [
    { label: 'Valor de adquisición', value: formatMoney(dep.valor_adquisicion) },
    { label: 'Vida útil', value: `${dep.vida_util_anios} años` },
    { label: 'Años transcurridos', value: `${dep.anios_transcurridos.toLocaleString('es-PE')} años` },
    { label: 'Depreciación anual', value: formatMoney(dep.depreciacion_anual) },
    { label: 'Depreciación acumulada', value: formatMoney(dep.depreciacion_acumulada) },
    { label: 'Valor residual', value: formatMoney(dep.valor_residual), strong: true }
  ];

  return (
    <Card className="shadow-sm">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">Valoración económica · depreciación lineal</h2>
          <Tag value="Release 2" severity="info" icon={primeIcon('pi pi-clock')} className="text-xs" />
        </div>
        <dl className="flex flex-col divide-y divide-border">
          {filas.map((f) => (
            <div key={f.label} className="flex items-center justify-between gap-4 py-2">
              <dt className="text-sm text-muted-foreground">{f.label}</dt>
              <dd className={`text-right tabular-nums text-sm ${f.strong ? 'font-bold text-foreground' : 'text-foreground'}`}>
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span id="dep-progress-label">Depreciado</span>
            <span className="tabular-nums">{pct} %</span>
          </div>
          <ProgressBar value={pct} showValue={false} style={{ height: '0.5rem' }} aria-labelledby="dep-progress-label" />
        </div>
        <p className="text-xs text-muted-foreground">
          Cálculo referencial (valor / vida útil). El método oficial queda sujeto a la directiva patrimonial vigente
          (RF-057, pasaporte del activo en Release 2).
        </p>
      </div>
    </Card>
  );
}
