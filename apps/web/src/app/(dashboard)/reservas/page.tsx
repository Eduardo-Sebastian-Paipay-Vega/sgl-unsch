/**
 * SCR-034 · `/reservas` · Calendario y Reservas Extraordinarias de Laboratorios
 * RF-062, RF-063, RF-076 · CU-ACA-62, CU-ACA-63, CU-ACA-76.
 */
import { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { ReservasScreen } from '@/modules/academic/screens/reservas/ReservasScreen';

export default function ReservasPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="table" rows={8} />}>
      <ReservasScreen />
    </Suspense>
  );
}
