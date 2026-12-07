/** SCR-018 (`/incidencias/[id]`) · 5 estados UI: Loading/Skeleton, Ideal, Empty, Error (Reintentar + traceId), Overflow. */
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { IncidentDetail360Screen } from '@/modules/support/screens/incidents/IncidentDetail360Screen';
import { SupportTableSkeleton } from '@/modules/support/shared/support-ui';

export const metadata: Metadata = {
  title: 'Detalle 360 de Incidencia | SGL-UNSCH'
};

export default async function IncidenciaDetallePage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense
      fallback={<SupportTableSkeleton rows={6} columns={4} label="Cargando detalle de incidencia" />}
    >
      <IncidentDetail360Screen incidentId={id} />
    </Suspense>
  );
}
