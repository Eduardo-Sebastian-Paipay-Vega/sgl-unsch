'use client';

import React from 'react';
import { Dropdown } from 'primereact/dropdown';
import { FloatLabel } from 'primereact/floatlabel';
import { InputText } from 'primereact/inputtext';
import { Card } from 'primereact/card';
import { Tag } from 'primereact/tag';
import type { HighEndEquipmentDTO } from '../../adapters/academic.adapter';

export interface EquipmentFilterBarProps {
  equipments: HighEndEquipmentDTO[];
  selectedEquipmentId: string;
  onSelectEquipment: (id: string) => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  totalRunsCount: number;
  totalHoursFiltered: number;
}

export function EquipmentFilterBar({
  equipments,
  selectedEquipmentId,
  onSelectEquipment,
  searchQuery,
  onSearchChange,
  totalRunsCount,
  totalHoursFiltered
}: EquipmentFilterBarProps) {
  const options = [
    { label: 'Todos los equipos de alta gama', value: 'ALL' },
    ...equipments.map((e) => ({
      label: `${e.codigo_patrimonial} · ${e.nombre}`,
      value: e.id
    }))
  ];

  const selectedEquipment = equipments.find(
    (e) => e.id === selectedEquipmentId
  );

  const calSeverity =
    selectedEquipment?.estado_calibracion === 'VIGENTE'
      ? 'success'
      : selectedEquipment?.estado_calibracion === 'POR_VENCER'
        ? 'warning'
        : 'danger';

  return (
    <section
      aria-label="Filtros y resumen de equipamiento científico"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
    >
      <div className="lg:col-span-8 bg-card border border-border rounded-2xl p-4 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="bitacora-filter-eq"
            className="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
          >
            Equipo de Alta Gama
          </label>
          <Dropdown
            inputId="bitacora-filter-eq"
            value={selectedEquipmentId}
            options={options}
            filter
            filterPlaceholder="Buscar por código o equipo..."
            onChange={(e) => onSelectEquipment(e.value as string)}
            className="w-full min-h-[44px] text-base md:text-sm"
          />
        </div>

        <div className="pt-2 md:pt-0">
          <FloatLabel>
            <InputText
              id="bitacora-filter-vri"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full min-h-[44px] text-base md:text-sm"
            />
            <label htmlFor="bitacora-filter-vri">
              Proyecto VRI o investigador
            </label>
          </FloatLabel>
        </div>
      </div>

      <Card className="lg:col-span-4 border border-border rounded-2xl shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Horas Acumuladas
            </p>
            <p className="text-2xl font-bold text-foreground tabular-nums mt-1">
              {selectedEquipment
                ? `${selectedEquipment.horas_acumuladas.toFixed(1)} h`
                : `${totalHoursFiltered.toFixed(1)} h`}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
              {totalRunsCount} corridas registradas
            </p>
          </div>

          {selectedEquipment && (
            <Tag
              value={`Calibración: ${selectedEquipment.estado_calibracion.replace('_', ' ')}`}
              severity={calSeverity}
            />
          )}
        </div>
      </Card>
    </section>
  );
}
