/** SCR-024 (`/base-conocimientos`) · 5 estados UI: Loading/Skeleton, Ideal, Empty, Error (Reintentar + traceId), Overflow. */
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { KnowledgeBaseScreen } from '@/modules/support/screens/knowledge/KnowledgeBaseScreen';
import { SupportCardsSkeleton } from '@/modules/support/shared/support-ui';

export const metadata: Metadata = {
  title: 'Base de Conocimientos Técnicos | SGL-UNSCH',
  description:
    'Repositorio de guías de diagnóstico, mantenimiento de equipos y protocolos SST de laboratorios UNSCH (RF-073).'
};

export default function BaseConocimientosPage() {
  return (
    <Suspense fallback={<SupportCardsSkeleton count={6} />}>
      <KnowledgeBaseScreen />
    </Suspense>
  );
}
