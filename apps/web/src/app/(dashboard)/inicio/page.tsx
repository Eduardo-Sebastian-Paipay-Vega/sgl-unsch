import React, { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { InicioDashboardScreen } from '@/modules/analytics/screens/dashboard/InicioDashboardScreen';

/**
 * SCR-025 (`/inicio`) — Dashboard Operativo por Laboratorio en Tiempo Real (RF-033, RF-036).
 *
 * Estados UI documentados:
 * - Loading / Skeleton: `<LoadingSkeleton variant="cards" rows={4} />` en Suspense y Skeleton Bento Grid interno.
 * - Empty: Mensaje accionable cuando no existen incidencias ni alertas para el ámbito/período con acción para ampliar el rango.
 * - Error: `<ErrorScreen>` con `traceId` y `<Toast sticky: true>` con botón de reintento.
 */
export default function InicioPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="cards" rows={4} />}>
      <InicioDashboardScreen />
    </Suspense>
  );
}
