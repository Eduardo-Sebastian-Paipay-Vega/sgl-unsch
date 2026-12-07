import React, { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { LabMapScreen } from '@/modules/analytics/screens/lab-map/LabMapScreen';

/**
 * SCR-026 (`/laboratorios/[id]/mapa`) — Visualizador Interactivo 2D de Mapas de Laboratorio (RF-058).
 *
 * Estados UI gestionados por `LabMapScreen`:
 * - Loading / Skeleton: `LoadingSkeleton` (fallback de `Suspense`) y esqueletos de lienzo en `LabMapScreen`.
 * - Empty: "Esta sala aún no tiene configurado un mapa de distribución física" con CTA para roles autorizados.
 * - Error: `ErrorScreen` con `traceId`, botón Reintentar y `Toast` `sticky: true`.
 */
export default async function LaboratorioMapaPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<LoadingSkeleton variant="detail" rows={4} />}>
      <LabMapScreen labId={id} />
    </Suspense>
  );
}
