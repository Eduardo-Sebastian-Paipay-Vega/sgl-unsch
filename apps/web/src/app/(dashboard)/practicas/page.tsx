/**
 * SCR-033 · `/practicas` · Gestión de Prácticas Académicas (Puestos, Asistencia y Despacho)
 * RF-054, RF-055, RF-079 · CU-ACA-54, CU-ACA-55, CU-ACA-79.
 */
import { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { PracticasScreen } from '@/modules/academic/screens/practicas/PracticasScreen';

export default function PracticasPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="table" rows={8} />}>
      <PracticasScreen />
    </Suspense>
  );
}
