import React, { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { AnaliticaScreen } from '@/modules/analytics/screens/analytics/AnaliticaScreen';

/**
 * SCR-028 (`/analitica`) — Analítica Económica (TCO), Riesgo y Detección de Anomalías.
 *
 * Trazabilidad: RF-070, RF-071, RF-032, RF-072 · CU-REP-70, CU-REP-71, CU-ANL-32, CU-REP-72.
 *
 * Estados UI cubiertos:
 * - Loading/Skeleton: `<LoadingSkeleton variant="cards" rows={4} />` en Suspense, Skeleton en KPIs/gráficos/tablas y `ProgressBar` en evaluación bajo demanda.
 * - Empty: *"No se registran suficientes datos históricos para el cálculo de TCO"* con acción para ampliar el alcance.
 * - Error: `ErrorScreen` con `traceId` y botón **Reintentar**, más `Toast` persistente (`sticky: true`).
 */
export default function AnaliticaPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="cards" rows={4} />}>
      <AnaliticaScreen />
    </Suspense>
  );
}
