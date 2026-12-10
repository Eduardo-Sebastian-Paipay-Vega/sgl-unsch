/** SCR-022 (`/metrologia`) · 5 estados UI: Loading/Skeleton, Ideal, Empty, Error (Reintentar + traceId), Overflow. */
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { MetrologyScreen } from '@/modules/support/screens/metrology/MetrologyScreen';
import { SupportTableSkeleton } from '@/modules/support/shared/support-ui';

export const metadata: Metadata = {
  title: 'Metrología y Calibración · SGL-UNSCH',
  description:
    'Control de vigencia metrológica, incertidumbre expandida y certificados ISO/IEC 17025 (SCR-022).'
};

export default function MetrologiaPage() {
  return (
    <Suspense
      fallback={
        <SupportTableSkeleton
          rows={5}
          columns={7}
          label="Cargando instrumentos de metrología"
        />
      }
    >
      <MetrologyScreen />
    </Suspense>
  );
}
