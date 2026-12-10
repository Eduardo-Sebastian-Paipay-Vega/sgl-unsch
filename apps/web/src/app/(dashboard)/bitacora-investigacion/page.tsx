/**
 * SCR-036 · `/bitacora-investigacion` · Bitácora Experimental de Equipamiento de Alta Gama
 * RF-085 · CU-ACA-85.
 */
import { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { BitacoraInvestigacionScreen } from '@/modules/academic/screens/bitacora-investigacion/BitacoraInvestigacionScreen';

export default function BitacoraInvestigacionPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="table" rows={6} />}>
      <BitacoraInvestigacionScreen />
    </Suspense>
  );
}
