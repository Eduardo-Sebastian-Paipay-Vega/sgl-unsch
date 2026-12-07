/** SCR-017 (`/incidencias`) · 5 estados UI: Loading/Skeleton, Ideal, Empty, Error (Reintentar + traceId), Overflow. */
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { IncidentsInboxScreen } from '@/modules/support/screens/incidents/IncidentsInboxScreen';
import { SupportTableSkeleton } from '@/modules/support/shared/support-ui';

export const metadata: Metadata = {
  title: 'Bandeja de Incidencias | SGL-UNSCH'
};

export default function IncidenciasPage() {
  return (
    <Suspense fallback={<SupportTableSkeleton rows={7} columns={7} label="Cargando incidencias" />}>
      <IncidentsInboxScreen />
    </Suspense>
  );
}
