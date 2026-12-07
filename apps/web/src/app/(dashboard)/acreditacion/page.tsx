import React, { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { AcreditacionScreen } from '@/modules/analytics/screens/accreditation/AcreditacionScreen';

/**
 * SCR-029 (`/acreditacion`) — Dossier de Acreditación Universitaria ICACIT / SUNEDU (RF-087, RF-088).
 *
 * Estados UI documentados:
 * - Loading / Skeleton: `<LoadingSkeleton variant="detail" rows={5} />` en Suspense y Skeleton de resumen/acordeón durante consulta.
 * - Empty: `"Selecciona un programa académico para evaluar el dossier"` antes de seleccionar `escuela_id`.
 * - Error: `<ErrorScreen>` con `traceId` y `<Toast sticky: true>` con botón de reintento al fallar evaluación o compilación.
 */
export default function AcreditacionPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="detail" rows={5} />}>
      <AcreditacionScreen />
    </Suspense>
  );
}
