/**
 * SCR-035 · `/open-lab` · Portal Estudiante / Turnos Libres Open Lab
 * RF-083 · CU-ACA-83 · RBAC: ADMIN, DIFERIDO:RF-083/DP-02.
 */
import { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { OpenLabScreen } from '@/modules/academic/screens/open-lab/OpenLabScreen';

export default function OpenLabPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="cards" rows={3} />}>
      <OpenLabScreen />
    </Suspense>
  );
}
