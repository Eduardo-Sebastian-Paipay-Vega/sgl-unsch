/**
 * SCR-008 · /activos/nuevo — Alta individual de activo (RF-007, RF-008, RF-009, RF-011,
 * RF-012, RF-013, RF-060, RF-046). La ruta solo orquesta: la pantalla vive en
 * `modules/assets/screens/asset-create` (CMP-001..CMP-008).
 *
 * Estados cubiertos por la pantalla:
 *  - Ideal: formulario con catálogos cargados.
 *  - Loading: Skeleton Form (fallback de Suspense y carga de catálogos).
 *  - Empty: formulario en blanco; ficha técnica pendiente hasta elegir laboratorio.
 *  - Error: Message con código HTTP + traceId + Reintentar; Toast sticky en errores de envío (409/422/red).
 *  - Overflow: nombres largos truncados con title/Tooltip.
 */
import { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { AssetCreateScreen } from '@/modules/assets/screens/asset-create/AssetCreateScreen';

export default function NuevoActivoPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="form" />}>
      <AssetCreateScreen />
    </Suspense>
  );
}
