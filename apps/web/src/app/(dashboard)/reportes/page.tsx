import React, { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { ReportesScreen } from '@/modules/analytics/screens/reports/ReportesScreen';

/**
 * SCR-027 (`/reportes`) — Centro de Reportes Estructurados y Exportación CSV/XLSX/PDF.
 *
 * Trazabilidad: RF-034, RF-035 · CU-ANL-34, CU-ANL-35.
 *
 * Estados UI cubiertos:
 * - Loading/Skeleton: `<LoadingSkeleton variant="table" rows={6} />` en Suspense y Skeleton de tabla/gráfico al previsualizar; `ProgressBar` en exportación.
 * - Empty: Empty State inicial (*"Selecciona una plantilla o parámetros para previsualizar el reporte"*) y Empty State sin resultados con acción **Limpiar filtros**.
 * - Error: `Message` + `EmptyState` cuando supera 100,000 filas (preservando filtros), `ErrorScreen` con `traceId` y `Toast` (`sticky: true`).
 */
export default function ReportesPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="table" rows={6} />}>
      <ReportesScreen />
    </Suspense>
  );
}
