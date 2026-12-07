/** SCR-021 (`/prestamos-instrumental`) · 5 estados UI: Loading/Skeleton, Ideal, Empty, Error (Reintentar + traceId), Overflow. */
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { InstrumentalLoansScreen } from '@/modules/support/screens/loans/InstrumentalLoansScreen';
import { SupportTableSkeleton } from '@/modules/support/shared/support-ui';

export const metadata: Metadata = {
  title: 'Préstamos de Instrumental y Kits | SGL-UNSCH',
  description:
    'Terminal de despacho y devolución de kits de laboratorio con checklist y firma táctil SHA-256.'
};

export default function PrestamosInstrumentalPage() {
  return (
    <Suspense
      fallback={<SupportTableSkeleton rows={6} columns={5} label="Cargando préstamos de kits" />}
    >
      <InstrumentalLoansScreen />
    </Suspense>
  );
}
