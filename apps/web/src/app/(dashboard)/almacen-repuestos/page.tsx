/** SCR-023 (`/almacen-repuestos`) · 5 estados UI: Loading/Skeleton, Ideal, Empty, Error (Reintentar + traceId), Overflow. */
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { SparePartsScreen } from '@/modules/support/screens/warehouse/SparePartsScreen';
import { SupportTableSkeleton } from '@/modules/support/shared/support-ui';

export const metadata: Metadata = {
  title: 'Almacén de Repuestos TI | SGL-UNSCH',
  description:
    'Control de existencias de repuestos, alertas de stock crítico y despacho técnico vinculado a incidencias (RF-068).'
};

export default function AlmacenRepuestosPage() {
  return (
    <Suspense
      fallback={
        <SupportTableSkeleton
          rows={6}
          columns={7}
          label="Cargando almacén de repuestos"
        />
      }
    >
      <SparePartsScreen />
    </Suspense>
  );
}
