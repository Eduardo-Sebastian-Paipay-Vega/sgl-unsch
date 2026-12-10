'use client';

import React from 'react';
import { Button } from 'primereact/button';
import { CalendarPlus, Search } from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';

export interface ReservasHeaderProps {
  loading: boolean;
  onNewReservation: () => void;
  onSearchAlternatives: () => void;
}

export function ReservasHeader({
  loading,
  onNewReservation,
  onSearchAlternatives
}: ReservasHeaderProps) {
  return (
    <PageHeader
      title="Calendario y Reservas Extraordinarias"
      subtitle="Programación de salas sin traslapes horarios, auditoría de preparación previa y búsqueda de laboratorios alternativos."
      actions={
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <Button
            type="button"
            label="Buscar Alternativas"
            outlined
            icon={<Search className="w-4 h-4 mr-1.5" aria-hidden="true" />}
            onClick={onSearchAlternatives}
            className="min-h-[40px]"
          />
          <Button
            type="button"
            label="Nueva Reserva"
            loading={loading}
            icon={<CalendarPlus className="w-4 h-4 mr-1.5" aria-hidden="true" />}
            onClick={onNewReservation}
            className="min-h-[40px]"
          />
        </div>
      }
    />
  );
}
