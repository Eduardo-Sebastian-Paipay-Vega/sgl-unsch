'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-009 · CMP-001 (resumen lateral) — RF-015.
 * Card lateral con custodio, ubicación / pabellón, fecha de adquisición, garantía,
 * versión optimista (v{version}, RF-039) y última actualización. En móvil pasa debajo
 * de las pestañas.
 */
import React from 'react';
import { Card } from 'primereact/card';
import { Tag } from 'primereact/tag';
import type { ActivoDetalleDTO } from '../../adapters/assets.adapter';
import { formatDate, formatDateTime } from '../../lib/files';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-sm text-foreground">{children}</dd>
    </div>
  );
}

export function AssetSummaryAside({ activo }: { activo: ActivoDetalleDTO }) {
  const garantiaVigente = activo.garantia_hasta ? Date.parse(activo.garantia_hasta) >= Date.now() : null;
  return (
    <Card title="Resumen" className="shadow-sm" pt={{ title: { className: 'text-base' } }}>
      <dl className="flex flex-col gap-4">
        <Row label="Responsable custodio">{activo.responsable_custodio_nombre || '—'}</Row>
        <Row label="Ubicación">
          <span className="block">{activo.nombre_lab}</span>
          <span className="block text-muted-foreground">{activo.pabellon}</span>
          <span className="block font-mono text-xs tabular-nums text-muted-foreground">
            {activo.codigo_sala}
            {activo.codigo_puesto ? ` · ${activo.codigo_puesto}` : ''}
            {activo.posicion_fisica ? ` · ${activo.posicion_fisica}` : ''}
          </span>
        </Row>
        <Row label="Fecha de adquisición">
          <time className="tabular-nums" dateTime={activo.fecha_adquisicion ?? undefined}>
            {formatDate(activo.fecha_adquisicion)}
          </time>
        </Row>
        <Row label="Garantía">
          {activo.garantia_hasta ? (
            <span className="flex flex-wrap items-center gap-2">
              <time className="tabular-nums" dateTime={activo.garantia_hasta}>
                {formatDate(activo.garantia_hasta)}
              </time>
              <Tag
                value={garantiaVigente ? 'Vigente' : 'Vencida'}
                severity={garantiaVigente ? 'success' : 'secondary'}
                icon={primeIcon(garantiaVigente  ? 'pi pi-shield' : 'pi pi-clock')}
                className="text-xs"
              />
            </span>
          ) : (
            'Sin garantía registrada'
          )}
        </Row>
        <Row label="Versión">
          <span className="font-mono tabular-nums">v{activo.version}</span>
        </Row>
        <Row label="Actualizado">
          <time className="tabular-nums" dateTime={activo.actualizado_en}>
            {formatDateTime(activo.actualizado_en)}
          </time>
        </Row>
      </dl>
    </Card>
  );
}
