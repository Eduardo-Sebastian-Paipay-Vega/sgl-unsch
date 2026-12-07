'use client';

import React from 'react';
import { Button } from 'primereact/button';
import { PlusCircle } from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';

export interface BitacoraHeaderProps {
  loading: boolean;
  onNewRun: () => void;
}

export function BitacoraHeader({ loading, onNewRun }: BitacoraHeaderProps) {
  return (
    <PageHeader
      title="Bitácora Experimental de Equipamiento Científico"
      subtitle="Trazabilidad de corridas experimentales VRI-UNSCH, horas de uso acumuladas y verificación metrológica para SUNEDU / TCO M4."
      actions={
        <Button
          type="button"
          label="Registrar Corrida"
          loading={loading}
          icon={<PlusCircle className="w-4 h-4 mr-1.5" aria-hidden="true" />}
          onClick={onNewRun}
          className="min-h-[40px] w-full md:w-auto shrink-0"
        />
      }
    />
  );
}
