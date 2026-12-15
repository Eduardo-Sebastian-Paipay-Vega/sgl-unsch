'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Dropdown, type DropdownChangeEvent } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { Calendar } from 'primereact/calendar';
import { Button } from 'primereact/button';
import { RotateCcw, Search } from 'lucide-react';
import type { AuditActionCode } from '@sgl-unsch/contracts';
import type { AuditActionType } from '@/modules/integrity/adapters/integrity-audit.adapter';
import {
  AUDIT_ACTION_CODES,
  AUDIT_ENTITY_OPTIONS,
  normalizeAuditActionFilter
} from '@/modules/integrity/adapters/audit-actions';

export interface AuditFiltersState {
  entidad: string;
  accion: AuditActionCode | 'TODAS';
  query: string;
  dateRange: (Date | null)[] | null | undefined;
}

export interface AuditFilterToolbarProps {
  filters: AuditFiltersState;
  availableActions?: readonly string[];
  disabled?: boolean;
  onFiltersChange: (next: AuditFiltersState) => void;
  onClearFilters: () => void;
}

/** Entidades reales de `audit_logs.entidad` (ver `audit-actions.ts`); la API filtra por igualdad exacta. */
export const ENTIDAD_OPTIONS: Array<{ label: string; value: string }> = [
  { label: 'Todas las entidades', value: 'TODAS' },
  ...AUDIT_ENTITY_OPTIONS.map((o) => ({ label: o.label, value: o.value }))
];

/**
 * Acciones reales que registra la API (ver `audit-actions.ts`), con búsqueda dentro del
 * desplegable. La API filtra por igualdad exacta, así que solo se ofrecen códigos que existen.
 */
export const ACCION_OPTIONS: Array<{ label: string; value: AuditActionType | 'TODAS' }> = [
  { label: 'Todas las acciones', value: 'TODAS' },
  ...AUDIT_ACTION_CODES.map((code) => ({ label: code, value: code }))
];
function validateDateRange(range: (Date | null)[] | null | undefined): string | null {
  if (!range || range.length === 0) return null;
  const [start, end] = range;
  if (start && !end) {
    return 'Selecciona la fecha de fin para completar el rango.';
  }
  if (start && end && start.getTime() > end.getTime()) {
    return 'La fecha de inicio no puede ser posterior a la fecha de fin.';
  }
  return null;
}

/**
 * CMP-002 — AuditFilterToolbar (SCR-031 /auditoria, RF-037).
 * Filtros forenses por entidad, acción, actor/correlation_id (debounce 300ms)
 * y rango de fechas con validación en onBlur y re-validación en onChange tras error.
 */
export function AuditFilterToolbar({
  filters,
  availableActions = [],
  disabled = false,
  onFiltersChange,
  onClearFilters
}: AuditFilterToolbarProps) {
  const [searchDraft, setSearchDraft] = useState<string>(filters.query);
  const [dateError, setDateError] = useState<string | null>(null);

  const accionOptions = useMemo(() => {
    const merged = new Set<string>(AUDIT_ACTION_CODES);
    for (const code of availableActions) {
      const trimmed = code.trim();
      if (trimmed && trimmed !== 'TODAS') merged.add(trimmed);
    }
    if (filters.accion && filters.accion !== 'TODAS') {
      merged.add(filters.accion);
    }
    const sorted = Array.from(merged).sort((a, b) => a.localeCompare(b));
    return [
      { label: 'Todas las acciones', value: 'TODAS' },
      ...sorted.map((code) => ({ label: code, value: code }))
    ];
  }, [availableActions, filters.accion]);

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

  const handleEntidadChange = (e: DropdownChangeEvent) => {
    onFiltersChange({ ...filters, entidad: String(e.value ?? 'TODAS') });
  };

  const handleAccionChange = (e: DropdownChangeEvent) => {
    onFiltersChange({
      ...filters,
      accion: normalizeAuditActionFilter(e.value)
    });
  };

  const handleDateRangeChange = (nextRange: (Date | null)[] | null | undefined) => {
    if (dateError) {
      setDateError(validateDateRange(nextRange));
    } else if (nextRange && nextRange[0] && nextRange[1]) {
      setDateError(validateDateRange(nextRange));
    }
    onFiltersChange({ ...filters, dateRange: nextRange });
  };

  const handleDateRangeBlur = () => {
    setDateError(validateDateRange(filters.dateRange));
  };

  const handleClear = () => {
    setSearchDraft('');
    setDateError(null);
    onClearFilters();
  };

  return (
    <section
      aria-label="Filtros de auditoría"
      className="rounded-xl border border-border bg-card p-4 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        <div className="xl:col-span-3 flex flex-col gap-1.5">
          <label
            htmlFor="audit-filter-entidad"
            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Entidad
          </label>
          <Dropdown
            inputId="audit-filter-entidad"
            value={filters.entidad}
            options={ENTIDAD_OPTIONS}
            onChange={handleEntidadChange}
            filter
            filterPlaceholder="Buscar entidad"
            emptyFilterMessage="Sin coincidencias"
            disabled={disabled}
            placeholder="Todas las entidades"
            className="w-full min-h-[44px]"
          />
        </div>

        <div className="xl:col-span-2 flex flex-col gap-1.5">
          <label
            htmlFor="audit-filter-accion"
            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Acción
          </label>
          <Dropdown
            inputId="audit-filter-accion"
            value={filters.accion}
            options={accionOptions}
            onChange={handleAccionChange}
            disabled={disabled}
            filter
            filterPlaceholder="Buscar acción"
            emptyFilterMessage="Sin coincidencias"
            placeholder="Todas las acciones"
            className="w-full min-h-[44px]"
          />
        </div>

        <div className="xl:col-span-3 flex flex-col gap-1.5">
          <label
            htmlFor="audit-filter-query"
            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Actor, Entidad ID o Correlation ID
          </label>
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3 w-4 h-4 text-muted-foreground"
              aria-hidden="true"
            />
            <InputText
              id="audit-filter-query"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              disabled={disabled}
              placeholder="Buscar actor, correo o corr-..."
              className="w-full min-h-[44px] pl-9 text-base md:text-sm"
            />
          </div>
        </div>

        <div className="xl:col-span-3 flex flex-col gap-1.5">
          <label
            htmlFor="audit-filter-dates"
            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Rango de fechas
          </label>
          <Calendar
            inputId="audit-filter-dates"
            value={filters.dateRange}
            onChange={(e) => handleDateRangeChange(e.value ?? null)}
            onBlur={handleDateRangeBlur}
            selectionMode="range"
            readOnlyInput
            showButtonBar
            dateFormat="yy-mm-dd"
            disabled={disabled}
            placeholder="Inicio - Fin"
            aria-invalid={dateError !== null}
            aria-describedby={dateError ? 'audit-filter-dates-error' : undefined}
            className="w-full"
            inputClassName="w-full min-h-[44px] text-base md:text-sm"
          />
          {dateError && (
            <small
              id="audit-filter-dates-error"
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {dateError}
            </small>
          )}
        </div>

        <div className="xl:col-span-1 flex items-end">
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
