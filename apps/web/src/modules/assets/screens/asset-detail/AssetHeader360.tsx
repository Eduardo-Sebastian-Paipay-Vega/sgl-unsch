'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-009 · CMP-001 AssetHeader360 (RF-015).
 * BreadCrumb + Card persistente (sticky) con código institucional, categoría · marca ·
 * modelo, ubicación, los 3 ejes de estado (`AssetStateTags showAxis`), 1 CTA primario
 * "Editar Activo" (solo ADMIN / RESPONSABLE_LAB; deshabilitado si DE_BAJA, INV-ACT-01)
 * y acciones secundarias en `SplitButton`.
 */
import React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { SplitButton } from 'primereact/splitbutton';
import { Tooltip } from 'primereact/tooltip';
import type { MenuItem } from 'primereact/menuitem';
import type { ActivoDetalleDTO } from '../../adapters/assets.adapter';
import { AssetStateTags } from '../../components/AssetStateTags';

export interface AssetHeader360Props {
  activo: ActivoDetalleDTO;
  canEdit: boolean;
  onShowQr: () => void;
  onShowEstado: () => void;
  onReportIncident: () => void;
}

export function AssetHeader360({ activo, canEdit, onShowQr, onShowEstado, onReportIncident }: AssetHeader360Props) {
  const router = useRouter();
  const deBaja = activo.situacion_patrimonial === 'DE_BAJA';
  const subtitulo = [activo.categoria_nombre, activo.marca, activo.modelo].filter(Boolean).join(' · ');
  const ubicacion = [activo.codigo_sala, activo.codigo_puesto ? `Puesto ${activo.codigo_puesto}` : null]
    .filter(Boolean)
    .join(' · ');

  const secundarias: MenuItem[] = [
    {
      label: 'Reportar incidencia',
      icon: primeIcon('pi pi-exclamation-triangle'),
      disabled: deBaja,
      command: onReportIncident
    },
    ...(canEdit
      ? [{ label: 'Cambiar condición técnica', icon: primeIcon('pi pi-sync'), disabled: deBaja, command: onShowEstado }]
      : []),
    {
      label: 'Volver al inventario',
      icon: primeIcon('pi pi-list'),
      command: () => router.push('/activos')
    }
  ];

  // Fragmento: la Card debe ser hija directa del contenedor del screen para que
  // `sticky top-0` la mantenga visible durante todo el scroll de la ficha.
  return (
    <>
      <Card className="z-10 bg-card border border-border rounded-2xl md:sticky md:top-0" aria-labelledby="asset-detail-title">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <h2
              id="asset-detail-title"
              className="font-heading break-all font-mono text-2xl font-bold tabular-nums text-foreground md:text-3xl"
            >
              {activo.codigo_institucional}
            </h2>
            <Tooltip target=".asset-header-subtitle" position="bottom" />
            <p
              className="asset-header-subtitle max-w-2xl truncate text-sm text-muted-foreground md:text-base"
              data-pr-tooltip={subtitulo}
            >
              {subtitulo}
            </p>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <PrimeIcon name="pi-map-marker" className="w-4 h-4" />
              <span className="truncate">
                <span className="sr-only">Ubicación: </span>
                {ubicacion}
                {activo.nombre_lab ? ` — ${activo.nombre_lab}` : ''}
              </span>
            </p>
            <AssetStateTags
              condicion_tecnica={activo.condicion_tecnica}
              disponibilidad={activo.disponibilidad}
              situacion_patrimonial={activo.situacion_patrimonial}
              showAxis
              className="pt-2"
            />
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:items-start">
            {canEdit && (
              <Button
                type="button"
                label="Editar Activo"
                icon={primeIcon('pi pi-pencil')}
                disabled={deBaja}
                tooltip={deBaja ? 'Un activo DE_BAJA no admite modificaciones (INV-ACT-01).' : undefined}
                tooltipOptions={{ showOnDisabled: true, position: 'bottom' }}
                className="min-h-11 w-full justify-center sm:w-auto md:min-h-0"
                onClick={() => router.push(`/activos/${activo.id}/editar`)}
              />
            )}
            <SplitButton
              label="Ver QR"
              icon={primeIcon('pi pi-qrcode')}
              outlined
              severity="secondary"
              model={secundarias}
              onClick={onShowQr}
              className="w-full sm:w-auto"
              buttonClassName="min-h-11 flex-1 justify-center md:min-h-0"
              menuButtonClassName="min-h-11 md:min-h-0"
              menuButtonProps={{ 'aria-label': 'Más acciones del activo' }}
            />
          </div>
        </div>
      </Card>
    </>
  );
}
