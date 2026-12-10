'use client';

import React, { useState } from 'react';
import { Calendar } from 'primereact/calendar';
import { TabView, TabPanel } from 'primereact/tabview';
import { Tag } from 'primereact/tag';
import { Card } from 'primereact/card';
import { Clock, MapPin } from 'lucide-react';
import { ensureSpanishPrimeLocale } from '../../lib/prime-locale';
import {
  formatDateShort,
  formatTime24,
  useIsMobile
} from '../../lib/hooks';
import type { ReservaExtraordinariaDTO } from '../../adapters/academic.adapter';

ensureSpanishPrimeLocale();

export interface LabScheduleCalendarProps {
  reservas: ReservaExtraordinariaDTO[];
}

function getReservaSeverity(estado: ReservaExtraordinariaDTO['estado']) {
  if (estado === 'APROBADA') return 'success' as const;
  if (estado === 'RECHAZADA') return 'danger' as const;
  return 'warning' as const;
}

export function LabScheduleCalendar({ reservas }: LabScheduleCalendarProps) {
  const isMobile = useIsMobile(768);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date('2026-11-26T00:00:00-05:00'));

  const renderSlotItem = (r: ReservaExtraordinariaDTO) => (
    <div
      key={r.id}
      tabIndex={0}
      className="border border-border rounded-xl p-3 bg-background hover:border-brand-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary transition space-y-1.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="font-semibold text-sm text-foreground">{r.motivo}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {r.laboratorio_codigo} · {r.escuela} · {r.solicitante_nombre}
            </span>
          </p>
        </div>
        <Tag value={r.estado} severity={getReservaSeverity(r.estado)} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground pt-1">
        <span className="inline-flex items-center gap-1 font-medium text-foreground tabular-nums">
          <Clock className="w-3.5 h-3.5 text-brand-primary" aria-hidden="true" />
          {formatDateShort(r.fecha_inicio)} · {formatTime24(r.fecha_inicio)} – {formatTime24(r.fecha_fin)}
        </span>
        <span className="tabular-nums">
          Aforo: {r.aforo_requerido}/{r.capacidad_sala}
        </span>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Card
        title="Agenda Cronológica de Salas"
        className="border border-border rounded-2xl shadow-sm"
      >
        <div className="space-y-3">
          {reservas.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No hay franjas reservadas para los filtros seleccionados.
            </p>
          ) : (
            reservas.map(renderSlotItem)
          )}
        </div>
      </Card>
    );
  }

  const selectedDayStr = selectedDate.toISOString().slice(0, 10);
  const daySlots = reservas.filter(
    (r) => r.fecha_inicio.slice(0, 10) === selectedDayStr
  );

  return (
    <Card
      title="Disponibilidad y Franjas Ocupadas"
      className="border border-border rounded-2xl shadow-sm"
    >
      <TabView>
        <TabPanel header="Agenda Semanal">
          <div className="space-y-3 pt-2">
            {reservas.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No hay reservas registradas en esta semana.
              </p>
            ) : (
              reservas.map(renderSlotItem)
            )}
          </div>
        </TabPanel>

        <TabPanel header="Vista Mensual">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 items-start">
            <div className="lg:col-span-5">
              <Calendar
                inline
                value={selectedDate}
                onChange={(e) => {
                  if (e.value instanceof Date) setSelectedDate(e.value);
                }}
                locale="es"
                className="w-full"
              />
            </div>
            <div className="lg:col-span-7 space-y-3">
              <p className="text-sm font-semibold text-foreground tabular-nums">
                Franjas del {formatDateShort(selectedDate.toISOString())}
              </p>
              {daySlots.length === 0 ? (
                <p className="text-sm text-muted-foreground border border-dashed border-border rounded-xl p-4">
                  Todas las franjas horarias están libres en esta fecha.
                </p>
              ) : (
                daySlots.map(renderSlotItem)
              )}
            </div>
          </div>
        </TabPanel>
      </TabView>
    </Card>
  );
}
