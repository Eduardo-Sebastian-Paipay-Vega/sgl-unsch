'use client';

import React from 'react';
import { SelectButton } from 'primereact/selectbutton';
import { InputSwitch } from 'primereact/inputswitch';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Map as MapIcon, Table2, Save, Pencil, Lock } from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';
import type { CanonicalRole } from '@/modules/analytics/adapters/analytics.adapter';

export type LabMapViewMode = 'MAP' | 'TABLE';

export interface MapHeaderToolbarProps {
  codigoSala: string;
  nombreLab: string;
  pabellon: string;
  piso: string;
  version: number;
  viewMode: LabMapViewMode;
  onViewModeChange: (mode: LabMapViewMode) => void;
  editMode: boolean;
  onEditModeChange: (next: boolean) => void;
  isDirty: boolean;
  isSaving: boolean;
  onSaveLayout: () => void;
  userRole: CanonicalRole;
  hasCoordinateErrors?: boolean;
}

const VIEW_OPTIONS: { label: string; value: LabMapViewMode; icon: React.ReactNode }[] = [
  { label: 'Mapa 2D', value: 'MAP', icon: <MapIcon className="w-4 h-4 mr-1.5" aria-hidden="true" /> },
  { label: 'Tabla Accesible', value: 'TABLE', icon: <Table2 className="w-4 h-4 mr-1.5" aria-hidden="true" /> }
];

export function MapHeaderToolbar({
  codigoSala,
  nombreLab,
  pabellon,
  piso,
  version,
  viewMode,
  onViewModeChange,
  editMode,
  onEditModeChange,
  isDirty,
  isSaving,
  onSaveLayout,
  userRole,
  hasCoordinateErrors = false
}: MapHeaderToolbarProps) {
  const canEditLayout = userRole === 'ADMIN' || userRole === 'RESPONSABLE_LAB';

  return (
    <PageHeader
      title={nombreLab}
      subtitle={`${pabellon} · ${piso} · Distribución física 2D de puestos de trabajo`}
      badges={
        <>
          <Tag
            value={`Sala ${codigoSala}`}
            className="bg-accent-ivory text-brand-primary border border-border text-xs font-semibold"
          />
          <Tag
            value={`v${version}`}
            className="bg-muted text-muted-foreground border border-border text-xs font-mono tabular-nums"
          />
        </>
      }
      toolbarRight={
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
          <SelectButton
            value={viewMode}
            options={VIEW_OPTIONS}
            optionLabel="label"
            optionValue="value"
            onChange={(e) => {
              if (e.value) onViewModeChange(e.value as LabMapViewMode);
            }}
            itemTemplate={(option: (typeof VIEW_OPTIONS)[number]) => (
              <span className="inline-flex items-center min-h-[28px] px-1 text-xs sm:text-sm font-medium">
                {option.icon}
                <span>{option.label}</span>
              </span>
            )}
            aria-label="Seleccionar modo de visualización del laboratorio"
            className="min-h-[44px]"
          />

          {canEditLayout ? (
            <div className="flex items-center justify-between sm:justify-start gap-3 px-3 py-2 rounded-lg border border-border bg-muted/40 min-h-[44px]">
              <label
                htmlFor="lab-map-edit-switch"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-foreground cursor-pointer select-none"
              >
                <Pencil className="w-4 h-4 text-brand-primary" aria-hidden="true" />
                <span>Modo Edición</span>
              </label>
              <InputSwitch
                inputId="lab-map-edit-switch"
                checked={editMode}
                onChange={(e) => onEditModeChange(Boolean(e.value))}
                aria-label="Activar o desactivar modo edición de coordenadas 2D"
              />
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-muted/40 text-xs text-muted-foreground min-h-[44px]">
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Solo lectura ({userRole})</span>
            </div>
          )}

          {canEditLayout && editMode && (
            <Button
              type="button"
              label={isSaving ? 'Guardando...' : 'Guardar Layout'}
              icon={<Save className="w-4 h-4 mr-1.5" aria-hidden="true" />}
              loading={isSaving}
              disabled={!isDirty || isSaving || hasCoordinateErrors}
              onClick={onSaveLayout}
              className="min-h-[44px] bg-brand-primary border-brand-primary text-primary-foreground font-semibold"
              aria-label="Guardar distribución física 2D del laboratorio"
            />
          )}
        </div>
      }
    >
      {editMode && isDirty && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 text-xs font-medium text-brand-primary bg-accent-ivory border border-border rounded-lg px-3 py-2"
        >
          <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            Hay cambios pendientes en las coordenadas de puestos. Presiona <strong>Guardar Layout</strong> para confirmar.
          </span>
        </div>
      )}
    </PageHeader>
  );
}
