'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-007 · `/activos` · RF-016, RF-017 · CMP-004 BulkAndRowActions (barra contextual)
 * `Toolbar` visible solo con ≥1 fila seleccionada: contador "{N} seleccionados",
 * "Exportar seleccionados" (loading anti double-submit) y "Quitar selección".
 */
import React from 'react';
import { Button } from 'primereact/button';
import { Toolbar } from 'primereact/toolbar';

export interface BulkActionBarProps {
  count: number;
  isExporting: boolean;
  onExportSelected: () => void;
  onClearSelection: () => void;
}

export function BulkActionBar({ count, isExporting, onExportSelected, onClearSelection }: BulkActionBarProps) {
  if (count < 1) return null;
  return (
    <Toolbar
      role="region"
      aria-label="Acciones sobre la selección"
      className="border-primary/30 bg-primary/5 px-4 py-2"
      start={
        <span className="text-sm font-semibold text-foreground tabular-nums" aria-live="polite">
          {count === 1 ? '1 seleccionado' : `${count} seleccionados`}
        </span>
      }
      end={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            label="Quitar selección"
            icon={primeIcon('pi pi-times')}
            text
            size="small"
            onClick={onClearSelection}
            className="min-h-11 md:min-h-0"
          />
          <Button
            type="button"
            label="Exportar seleccionados"
            icon={primeIcon('pi pi-download')}
            size="small"
            loading={isExporting}
            disabled={isExporting}
            onClick={onExportSelected}
            className="min-h-11 md:min-h-0"
          />
        </div>
      }
    />
  );
}
