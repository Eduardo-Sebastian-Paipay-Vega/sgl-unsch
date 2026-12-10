'use client';

import React, { useEffect, useState } from 'react';
import { Dropdown, type DropdownChangeEvent } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { RotateCcw, Search } from 'lucide-react';
import type {
  ConsistencyModule,
  ConsistencySeverity
} from '@/modules/integrity/adapters/integrity-audit.adapter';

export interface ConsistencyFiltersState {
  severidad: ConsistencySeverity | 'TODAS';
  modulo: ConsistencyModule | 'TODOS';
  query: string;
}

export interface InconsistencyFilterBarProps {
  filters: ConsistencyFiltersState;
  disabled?: boolean;
  onFiltersChange: (next: ConsistencyFiltersState) => void;
  onClearFilters: () => void;
}

const SEVERIDAD_OPTIONS: Array<{
  label: string;
  value: ConsistencySeverity | 'TODAS';
}> = [
  { label: 'Todas las severidades', value: 'TODAS' },
  { label: 'ALTA', value: 'ALTA' },
  { label: 'MEDIA', value: 'MEDIA' },
  { label: 'BAJA', value: 'BAJA' }
];

const MODULO_OPTIONS: Array<{ label: string; value: ConsistencyModule | 'TODOS' }> = [
  { label: 'Todos los módulos', value: 'TODOS' },
  { label: 'IDENTIDAD', value: 'IDENTIDAD' },
  { label: 'ACTIVOS', value: 'ACTIVOS' },
  { label: 'SOPORTE', value: 'SOPORTE' },
  { label: 'ACADEMICO', value: 'ACADEMICO' }
];

/**
 * CMP-003 — InconsistencyFilterBar (SCR-032 /auditoria/consistencia, RF-052).
 * Filtros por severidad, módulo y texto libre con debounce de 300ms.
 */
export function InconsistencyFilterBar({
  filters,
  disabled = false,
  onFiltersChange,
  onClearFilters
}: InconsistencyFilterBarProps) {
  const [searchDraft, setSearchDraft] = useState<string>(filters.query);

  useEffect(() => {
    setSearchDraft(filters.query);
  }, [filters.query]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchDraft !== filters.query) {
        onFiltersChange({ ...filters, query: searchDraft });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchDraft, filters, onFiltersChange]);

  const handleSeveridadChange = (e: DropdownChangeEvent) => {
    onFiltersChange({
      ...filters,
      severidad: (e.value as ConsistencySeverity | 'TODAS') ?? 'TODAS'
    });
  };

  const handleModuloChange = (e: DropdownChangeEvent) => {
    onFiltersChange({
      ...filters,
      modulo: (e.value as ConsistencyModule | 'TODOS') ?? 'TODOS'
    });
  };

  const handleClear = () => {
    setSearchDraft('');
    onClearFilters();
  };

  return (
    <section
      aria-label="Filtros de inconsistencias operacionales"
      className="rounded-xl border border-border bg-card p-4 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        <div className="xl:col-span-3 flex flex-col gap-1.5">
          <label
            htmlFor="consistency-filter-severidad"
            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Severidad
          </label>
          <Dropdown
            inputId="consistency-filter-severidad"
            value={filters.severidad}
            options={SEVERIDAD_OPTIONS}
            onChange={handleSeveridadChange}
            disabled={disabled}
            className="w-full min-h-[44px]"
          />
        </div>

        <div className="xl:col-span-3 flex flex-col gap-1.5">
          <label
            htmlFor="consistency-filter-modulo"
            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Módulo
          </label>
          <Dropdown
            inputId="consistency-filter-modulo"
            value={filters.modulo}
            options={MODULO_OPTIONS}
            onChange={handleModuloChange}
            disabled={disabled}
            className="w-full min-h-[44px]"
          />
        </div>

        <div className="xl:col-span-4 flex flex-col gap-1.5">
          <label
            htmlFor="consistency-filter-query"
            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Regla, Código o Descripción
          </label>
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3 w-4 h-4 text-muted-foreground"
              aria-hidden="true"
            />
            <InputText
              id="consistency-filter-query"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              disabled={disabled}
              placeholder="Buscar regla INV-ACT, código o conflicto..."
              className="w-full min-h-[44px] pl-9 text-base md:text-sm"
            />
          </div>
        </div>

        <div className="xl:col-span-2 flex items-end">
          <Button
            type="button"
            label="Limpiar"
            severity="secondary"
            outlined
            icon={<RotateCcw className="w-4 h-4 mr-1.5" aria-hidden="true" />}
            disabled={disabled}
            onClick={handleClear}
            className="w-full min-h-[44px]"
          />
        </div>
      </div>
    </section>
  );
}
