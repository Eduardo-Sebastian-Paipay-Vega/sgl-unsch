/** SCR-020 (`/sst`) · 5 estados UI: Loading/Skeleton, Ideal, Empty, Error (Reintentar + traceId), Overflow. */
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { SstScreen } from '@/modules/support/screens/sst/SstScreen';
import { SupportTableSkeleton } from '@/modules/support/shared/support-ui';

export const metadata: Metadata = {
  title: 'Seguridad de Laboratorio (SST) y MSDS | SGL-UNSCH',
  description:
    'Hojas de seguridad química MSDS (SGA), verificación de EPP al ingreso y control de dispositivos SST.'
};

export default function SstPage() {
  return (
    <Suspense fallback={<SupportTableSkeleton rows={6} columns={6} label="Cargando módulo SST" />}>
      <SstScreen />
    </Suspense>
  );
}
