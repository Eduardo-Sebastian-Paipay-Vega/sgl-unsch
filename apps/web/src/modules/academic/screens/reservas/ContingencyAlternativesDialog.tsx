'use client';

import React, { useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { InputNumber } from 'primereact/inputnumber';
import { Calendar } from 'primereact/calendar';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Search } from 'lucide-react';
import { ensureSpanishPrimeLocale } from '../../lib/prime-locale';
import { AcademicField } from '../../components/AcademicCommon';
import type { ContingencyAlternativeDTO } from '../../adapters/academic.adapter';

ensureSpanishPrimeLocale();

export interface ContingencyAlternativesDialogProps {
  visible: boolean;
  loading: boolean;
  alternatives: ContingencyAlternativeDTO[];
  onHide: () => void;
  onSearch: (payload: {
    fechaInicio: string;
    fechaFin: string;
    aforoMinimo: number;
  }) => Promise<void>;
  onSelectAlternative: (labId: string) => void;
}

export function ContingencyAlternativesDialog({
  visible,
  loading,
  alternatives,
  onHide,
  onSearch,
  onSelectAlternative
}: ContingencyAlternativesDialogProps) {
  const [aforoMinimo, setAforoMinimo] = useState<number>(15);
  const [fechaInicio, setFechaInicio] = useState<Date>(
    new Date('2026-11-27T09:00:00-05:00')
  );
  const [fechaFin, setFechaFin] = useState<Date>(
    new Date('2026-11-27T11:00:00-05:00')
  );

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSearch({
      fechaInicio: fechaInicio.toISOString(),
      fechaFin: fechaFin.toISOString(),
      aforoMinimo
    });
  };

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      header="Contingencia: Buscar Laboratorios Alternativos"
      dismissableMask={false}
      modal
      className="w-[95vw] max-w-[760px]"
    >
      <div className="space-y-4 pt-1">
        <form
          onSubmit={(e) => void handleSearch(e)}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <AcademicField id="alt-inicio" label="Inicio">
            <Calendar
              inputId="alt-inicio"
              value={fechaInicio}
              onChange={(e) => e.value instanceof Date && setFechaInicio(e.value)}
              showTime
              hourFormat="24"
              dateFormat="dd/mm/yy"
              locale="es"
              inputClassName="min-h-[44px] text-base md:text-sm w-full tabular-nums"
              className="w-full"
            />
          </AcademicField>

          <AcademicField id="alt-fin" label="Fin">
            <Calendar
              inputId="alt-fin"
              value={fechaFin}
              onChange={(e) => e.value instanceof Date && setFechaFin(e.value)}
              showTime
              hourFormat="24"
              dateFormat="dd/mm/yy"
              locale="es"
              inputClassName="min-h-[44px] text-base md:text-sm w-full tabular-nums"
              className="w-full"
            />
          </AcademicField>

          <AcademicField id="alt-aforo" label="Aforo mínimo">
            <InputNumber
              inputId="alt-aforo"
              value={aforoMinimo}
              min={1}
              onValueChange={(e) => setAforoMinimo(e.value ?? 1)}
              inputClassName="min-h-[44px] text-base md:text-sm tabular-nums w-full"
              className="w-full"
            />
          </AcademicField>

          <Button
            type="submit"
            label="Buscar"
            loading={loading}
            icon={<Search className="w-4 h-4 mr-1.5" aria-hidden="true" />}
            className="min-h-[44px]"
          />
        </form>

        <DataTable
          value={alternatives}
          dataKey="laboratorio_id"
          emptyMessage="Ejecuta una búsqueda para listar salas equivalentes disponibles."
          className="text-sm"
        >
          <Column
            field="codigo"
            header="Sala"
            body={(a: ContingencyAlternativeDTO) => (
              <span className="font-mono font-semibold tabular-nums">
                {a.codigo}
              </span>
            )}
          />
          <Column field="nombre" header="Laboratorio" />
          <Column
            header="Puestos"
            body={(a: ContingencyAlternativeDTO) => (
              <span className="tabular-nums">
                {a.puestos_habilitados}/{a.capacidad_sala}
              </span>
            )}
          />
          <Column
            header="Compatibilidad"
            body={(a: ContingencyAlternativeDTO) => (
              <span className="tabular-nums font-medium">
                {a.coincidencia_equipamiento}%
              </span>
            )}
          />
          <Column
            header="Franja"
            body={(a: ContingencyAlternativeDTO) => (
              <Tag
                value={a.disponible_en_franja ? 'LIBRE' : 'OCUPADA'}
                severity={a.disponible_en_franja ? 'success' : 'danger'}
              />
            )}
          />
          <Column
            header="Acción"
            align="right"
            body={(a: ContingencyAlternativeDTO) => (
              <Button
                type="button"
                label="Elegir"
                size="small"
                disabled={!a.disponible_en_franja}
                onClick={() => onSelectAlternative(a.laboratorio_id)}
                className="min-h-[38px]"
              />
            )}
          />
        </DataTable>
      </div>
    </Dialog>
  );
}
