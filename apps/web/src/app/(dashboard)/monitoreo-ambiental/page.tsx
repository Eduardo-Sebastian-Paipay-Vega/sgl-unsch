import React, { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { MonitoreoAmbientalScreen } from '@/modules/analytics/screens/iot-monitoring/MonitoreoAmbientalScreen';

/**
 * SCR-030 (`/monitoreo-ambiental`) — Monitoreo Ambiental IoT en Tiempo Real (RF-089).
 *
 * Estados UI gestionados por `MonitoreoAmbientalScreen`:
 * - Loading / Skeleton: `LoadingSkeleton` (fallback de `Suspense`) y `TelemetryKnobsSkeleton` con `Knob` circular.
 * - Empty: "Esta sala no cuenta con sensores ambientales IoT registrados".
 * - Error: `ErrorScreen` con `traceId`, botón Reintentar y `Toast` `sticky: true` `aria-live="assertive"`.
 */
export default function MonitoreoAmbientalPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="cards" rows={4} />}>
      <MonitoreoAmbientalScreen />
    </Suspense>
  );
}
