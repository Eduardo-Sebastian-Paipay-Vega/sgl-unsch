'use client';

import React from 'react';
import { Dropdown } from 'primereact/dropdown';
import { Calendar } from 'primereact/calendar';
import { ensureSpanishPrimeLocale } from '../../lib/prime-locale';
import type { AcademicLabDTO } from '../../adapters/academic.adapter';

ensureSpanishPrimeLocale();

export interface CalendarFilterBarProps {
  faculties: string[];
  selectedFaculty: string;
  onSelectFaculty: (val: string) => void;
  labs: AcademicLabDTO[];
  selectedLabId: string;
  onSelectLabId: (val: string) => void;
  dateRange: (Date | null)[] | null;
  onDateRangeChange: (range: (Date | null)[] | null) => void;
}

export function CalendarFilterBar({
  faculties,
  selectedFaculty,
  onSelectFaculty,
  labs,
  selectedLabId,
  onSelectLabId,
  dateRange,
  onDateRangeChange
}: CalendarFilterBarProps) {
  const facultyOptions = [
    { label: 'Todas las facultades', value: 'ALL' },
    ...faculties.map((f) => ({ label: f, value: f }))
  ];

  const labOptions = [
    { label: 'Todos los laboratorios', value: 'ALL' },
    ...labs.map((l) => ({ label: `${l.codigo} — ${l.nombre}`, value: l.id }))
  ];

  return (
    <section
      aria-label="Filtros de calendario y reservas"
      className="bg-card border border-border rounded-2xl p-4 shadow-sm"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="res-filter-faculty"
            className="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
          >
            Facultad
          </label>
          <Dropdown
            inputId="res-filter-faculty"
            value={selectedFaculty}
            options={facultyOptions}
            filter
            filterPlaceholder="Buscar facultad..."
            onChange={(e) => onSelectFaculty(e.value as string)}
            className="w-full min-h-[44px] text-base md:text-sm"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="res-filter-lab"
            className="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
          >
            Laboratorio
          </label>
          <Dropdown
            inputId="res-filter-lab"
            value={selectedLabId}
            options={labOptions}
            filter
            filterPlaceholder="Buscar sala..."
            onChange={(e) => onSelectLabId(e.value as string)}
            className="w-full min-h-[44px] text-base md:text-sm"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="res-filter-range"
            className="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
          >
            Rango de Fechas
          </label>
          <Calendar
            inputId="res-filter-range"
            value={dateRange}
            onChange={(e) =>
              onDateRangeChange((e.value as (Date | null)[] | null) ?? null)
            }
            selectionMode="range"
            readOnlyInput
            showButtonBar
            dateFormat="dd/mm/yy"
            locale="es"
            placeholder="Seleccionar rango"
            inputClassName="min-h-[44px] text-base md:text-sm w-full"
            className="w-full"
          />
        </div>
      </div>
    </section>
  );
}
