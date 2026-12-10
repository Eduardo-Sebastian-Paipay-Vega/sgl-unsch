/**
 * SCR-007 · `/activos` · Inventario General de Activos TI e Instrumental
 * RF-016, RF-017 · CU-ACT-16, CU-ACT-17 · CMP-001..CMP-005 (en `InventoryScreen`).
 *
 * Esta página solo orquesta la ruta. Estados cubiertos por la pantalla:
 *  - Ideal: grilla compacta en Vista Fija con 3 Tag de estado por fila.
 *  - Loading: fallback `LoadingSkeleton variant="table"` + Skeleton de 10 filas.
 *  - Empty: dual `no-results` (Limpiar filtros) / `first-use` (+ Nuevo Activo).
 *  - Error: Message con código HTTP, traceId y "Reintentar consulta"; Toast sticky al exportar.
 *  - Overflow: truncate + Tooltip y paginación de servidor (25/50/100).
 */
import { Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { InventoryScreen } from '@/modules/assets/screens/inventory/InventoryScreen';

export default function ActivosPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="table" rows={10} />}>
      <InventoryScreen />
    </Suspense>
  );
}
