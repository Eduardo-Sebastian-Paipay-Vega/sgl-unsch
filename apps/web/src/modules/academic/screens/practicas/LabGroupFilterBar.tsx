'use client';

import React from 'react';
import { Dropdown } from 'primereact/dropdown';
import { FloatLabel } from 'primereact/floatlabel';
import { InputText } from 'primereact/inputtext';
import type {
  AcademicLabDTO,
  GrupoPracticaDTO
} from '../../adapters/academic.adapter';

export interface LabGroupFilterBarProps {
  labs: AcademicLabDTO[];
  selectedLabId: string;
  onSelectLab: (labId: string) => void;
  periods: string[];
  selectedPeriod: string;
  onSelectPeriod: (period: string) => void;
  grupos: GrupoPracticaDTO[];
  selectedGrupoId: string;
  onSelectGrupo: (grupoId: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  disabled?: boolean;
}

export function LabGroupFilterBar({
  labs,
  selectedLabId,
  onSelectLab,
  periods,
  selectedPeriod,
  onSelectPeriod,
  grupos,
  selectedGrupoId,
  onSelectGrupo,
  searchQuery,
  onSearchChange,
  disabled = false
}: LabGroupFilterBarProps) {
  const labOptions = labs.map((l) => ({
    label: `${l.codigo} — ${l.nombre}`,
    value: l.id
  }));

  const periodOptions = periods.map((p) => ({
    label: `Periodo ${p}`,
    value: p
  }));

  const grupoOptions = grupos.map((g) => ({
    label: `${g.codigo_asignatura} (${g.grupo_codigo}) — ${g.nombre_asignatura}`,
    value: g.id
  }));

  return (
    <section
      aria-label="Filtros de laboratorio y grupo de práctica"
      className="bg-card border border-border rounded-2xl p-4 shadow-sm"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-end">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-lab" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Laboratorio
          </label>
          <Dropdown
            inputId="filter-lab"
            value={selectedLabId}
            options={labOptions}
            onChange={(e) => onSelectLab(e.value as string)}
            filter
            filterPlaceholder="Buscar laboratorio..."
            placeholder="Seleccionar laboratorio"
            disabled={disabled}
            className="w-full min-h-[44px] text-base md:text-sm"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-period" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Periodo Académico
          </label>
          <Dropdown
            inputId="filter-period"
            value={selectedPeriod}
            options={periodOptions}
            onChange={(e) => onSelectPeriod(e.value as string)}
            placeholder="Seleccionar periodo"
            disabled={disabled}
            className="w-full min-h-[44px] text-base md:text-sm"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-grupo" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Grupo de Práctica
          </label>
          <Dropdown
            inputId="filter-grupo"
            value={selectedGrupoId}
            options={grupoOptions}
            onChange={(e) => onSelectGrupo(e.value as string)}
            filter
            filterPlaceholder="Buscar asignatura o grupo..."
            placeholder="Seleccionar grupo"
            disabled={disabled || grupoOptions.length === 0}
            className="w-full min-h-[44px] text-base md:text-sm"
          />
        </div>

        <div className="pt-2 md:pt-0">
          <FloatLabel>
            <InputText
              id="filter-student-search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              disabled={disabled}
              className="w-full min-h-[44px] text-base md:text-sm"
            />
            <label htmlFor="filter-student-search">
              Buscar estudiante o código
            </label>
          </FloatLabel>
        </div>
      </div>
    </section>
  );
}
