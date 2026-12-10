/**
 * SCR-011 · `/activos/importar` · Carga masiva atómica prevalidada (RF-041, CU-ACT-41)
 * CMP-001..CMP-006 en `modules/assets/screens/import`.
 *
 * Esta página solo orquesta la ruta. Estados cubiertos por el wizard:
 *  - Ideal: 3 pasos (archivo y destino → prevalidación → confirmación) con QR en PDF.
 *  - Loading: Skeleton de formulario (fallback de Suspense / sesión) y ProgressBar real
 *    de SHA-256, prevalidación y ejecución.
 *  - Empty: Paso 1 de primer uso con instrucciones de formato en el dropzone.
 *  - Error: 403 por rol, 413, 410 GONE, 422 (grilla de errores) y red/5xx con Toast sticky.
 *  - Overflow: grilla compacta paginada (25 filas) y truncate en celdas largas.
 */
import { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { ImportWizardScreen } from '@/modules/assets/screens/import';

export default function ImportarActivosPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="form" rows={5} />}>
      <ImportWizardScreen />
    </Suspense>
  );
}
