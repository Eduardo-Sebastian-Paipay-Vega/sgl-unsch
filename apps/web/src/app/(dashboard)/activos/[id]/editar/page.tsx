/**
 * SCR-010 · /activos/[id]/editar — Edición con concurrencia optimista (RF-009, RF-011,
 * RF-012, RF-013, RF-039). La ruta solo orquesta: la pantalla vive en
 * `modules/assets/screens/asset-edit` (CMP-001..CMP-007).
 *
 * Estados cubiertos por la pantalla:
 *  - Ideal: formulario precargado con la versión (If-Match) visible.
 *  - Loading: Skeleton Form (fallback de Suspense y carga inicial del activo).
 *  - Empty: no aplica; un id inexistente muestra error 404 ASSET_NOT_FOUND.
 *  - Error: 403/404 con Message y retorno a /activos; 412 con diálogo de resolución;
 *    422/red con Toast sticky + traceId y formulario intacto.
 *  - Overflow: valores largos truncados con title/Tooltip.
 */
import { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { AssetEditScreen } from '@/modules/assets/screens/asset-edit/AssetEditScreen';

export default function EditarActivoPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="form" />}>
      <AssetEditScreen />
    </Suspense>
  );
}
