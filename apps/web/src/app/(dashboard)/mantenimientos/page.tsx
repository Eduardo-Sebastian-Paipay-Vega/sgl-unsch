/** SCR-019 (`/mantenimientos`) · 5 estados UI: Loading/Skeleton, Ideal, Empty, Error (Reintentar + traceId), Overflow. */
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { MaintenanceScreen } from '@/modules/support/screens/maintenance/MaintenanceScreen';
import { SupportTableSkeleton } from '@/modules/support/shared/support-ui';

export const metadata: Metadata = {
  title: 'Mantenimiento Preventivo · SGL-UNSCH',
  description:
    'Programación, calendario y ejecución de checklists de mantenimiento preventivo por activo (SCR-019).'
};

export default function MantenimientosPage() {
  return (
    <Suspense
      fallback={
        <SupportTableSkeleton
          rows={6}
          columns={7}
          label="Cargando órdenes de mantenimiento preventivo"
        />
      }
    >
      <MaintenanceScreen />
    </Suspense>
  );
}
