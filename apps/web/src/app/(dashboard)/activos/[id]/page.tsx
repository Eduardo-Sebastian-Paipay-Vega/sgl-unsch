/**
 * SCR-009 `/activos/[id]` — Ficha Integral 360° del activo (M2 assets).
 * RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074 · CMP-001..CMP-008.
 *
 * La ruta solo orquesta: el comportamiento vive en `modules/assets/screens/asset-detail`.
 * Estados cubiertos por la pantalla:
 *  - Ideal: cabecera persistente con 3 ejes, pestañas `?tab=` y resumen lateral.
 *  - Loading: Skeleton 360° (fallback de Suspense y carga inicial) + Skeleton por pestaña.
 *  - Empty: por pestaña ("Sin eventos de traslado", "Sin incidencias registradas", "Sin datos de adquisición").
 *  - Error: 404 ASSET_NOT_FOUND / 403 con "Volver al inventario"; error genérico con traceId + Reintentar;
 *    412 en el cambio de estado; Toast sticky en errores de acciones.
 *  - Overflow: textos largos con truncate + Tooltip y paginación explícita de tickets.
 */
import React, { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { AssetDetailScreen } from '@/modules/assets/screens/asset-detail/AssetDetailScreen';

export default function ActivoDetallePage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="detail" />}>
      <AssetDetailScreen />
    </Suspense>
  );
}
