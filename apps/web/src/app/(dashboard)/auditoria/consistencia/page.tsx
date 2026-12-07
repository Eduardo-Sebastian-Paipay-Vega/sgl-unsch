/**
 * SCR-032 · Auditoría Automatizada de Consistencia Operacional
 * Ruta: /auditoria/consistencia · Módulo M5 integrity · RF-052 · CU-AUD-52.
 *
 * Orquestador de ruta (server component). La pantalla cliente `AuditoriaConsistenciaScreen`
 * cubre los 5 estados UI:
 * - Ideal: resumen de salud + verificador SHA-256 + tabla paginada con acciones `Revisar` / `Regularizar`.
 * - Loading/Skeleton: `LoadingSkeleton variant="table" rows={6}` en Suspense y `ProgressBar` en diagnóstico.
 * - Empty: estado positivo `"100% de coherencia: cero inconsistencias detectadas"` o sin resultados por filtro.
 * - Error: guardia estricta 403 Forbidden (exclusivo ADMIN) y 500 con `traceId` + `Toast sticky`.
 * - Partial/Overflow: descripciones largas de conflicto truncadas con `Tooltip`.
 */
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { AuditoriaConsistenciaScreen } from '@/modules/integrity/screens/consistency/AuditoriaConsistenciaScreen';

export const metadata: Metadata = {
  title: 'Consistencia Operacional · SGL-UNSCH'
};

export default function AuditoriaConsistenciaPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="table" rows={6} />}>
      <AuditoriaConsistenciaScreen />
    </Suspense>
  );
}
