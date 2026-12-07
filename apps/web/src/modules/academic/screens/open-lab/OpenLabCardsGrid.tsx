'use client';

import React from 'react';
import { DataView } from 'primereact/dataview';
import { Card } from 'primereact/card';
import { Badge } from 'primereact/badge';
import { ProgressBar } from 'primereact/progressbar';
import { Button } from 'primereact/button';
import { Tooltip } from 'primereact/tooltip';
import { CalendarClock, MapPin } from 'lucide-react';
import type { OpenLabAvailabilityDTO } from '../../adapters/academic.adapter';

export interface OpenLabCardsGridProps {
  labs: OpenLabAvailabilityDTO[];
  onReserveClick: (lab: OpenLabAvailabilityDTO) => void;
}

export function OpenLabCardsGrid({
  labs,
  onReserveClick
}: OpenLabCardsGridProps) {
  const renderLabCard = (lab: OpenLabAvailabilityDTO) => {
    const occupancyPct =
      lab.puestos_habilitados > 0
        ? Math.round((lab.puestos_ocupados / lab.puestos_habilitados) * 100)
        : 100;
    const isFull = lab.puestos_libres === 0;

    return (
      <div key={lab.laboratorio_id} className="w-full">
        <Tooltip target={`.openlab-name-${lab.laboratorio_id}`} position="top" />
        <Card className="border border-border rounded-2xl shadow-sm h-full flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-xs font-mono font-bold text-brand-primary uppercase tracking-wider">
                  {lab.codigo}
                </span>
                <h2
                  className={`openlab-name-${lab.laboratorio_id} text-base font-bold text-foreground truncate`}
                  data-pr-tooltip={lab.nombre}
                >
                  {lab.nombre}
                </h2>
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {lab.pabellon} · {lab.horario_open_lab}
                  </span>
                </p>
              </div>
              <Badge
                value={isFull ? '0' : String(lab.puestos_libres)}
                severity={isFull ? 'danger' : 'success'}
                className="tabular-nums shrink-0"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Ocupación actual</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {lab.puestos_libres} libres / {lab.puestos_habilitados} habilitados
                </span>
              </div>
              <ProgressBar
                value={occupancyPct}
                showValue={false}
                aria-label={`Ocupación de ${lab.codigo}: ${occupancyPct}%`}
                className="h-3"
              />
            </div>

            <Button
              type="button"
              label={isFull ? 'Sin puestos' : 'Reservar Turno'}
              disabled={isFull}
              icon={
                <CalendarClock className="w-4 h-4 mr-2" aria-hidden="true" />
              }
              onClick={() => onReserveClick(lab)}
              className="w-full min-h-[48px] text-base md:text-sm font-semibold"
            />
          </div>
        </Card>
      </div>
    );
  };

  return (
    <DataView
      value={labs}
      emptyMessage="No hay salas disponibles para Open Lab."
      listTemplate={(items) => (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(items as OpenLabAvailabilityDTO[]).map((lab) => renderLabCard(lab))}
        </div>
      )}
    />
  );
}
