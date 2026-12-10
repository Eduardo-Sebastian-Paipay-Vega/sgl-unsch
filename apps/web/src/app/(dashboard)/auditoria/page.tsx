/**
 * SCR-031 · Visor de Pistas de Auditoría Inmutables (WORM)
 * Ruta: /auditoria · Módulo M5 integrity · RF-037 · CU-SEG-37.
 *
 * Orquestador de ruta (server component). La pantalla cliente `AuditoriaWormScreen`
 * cubre los 5 estados UI:
 * - Ideal: tabla cronológica paginada en servidor con visor forense JSON diff y verificación SHA-256.
 * - Loading/Skeleton: `LoadingSkeleton variant="table" rows={10}` en Suspense y carga inicial.
 * - Empty: sin resultados para los criterios seleccionados, con acción de limpiar filtros.
 * - Error: guardia estricta 403 Forbidden (exclusivo ADMIN) y 500 con `traceId` + `Toast sticky`.
 * - Partial/Overflow: `correlation_id` y `agente_usuario` truncados con `Tooltip` y copia rápida.
 */
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { AuditoriaWormScreen } from '@/modules/integrity/screens/audit-log/AuditoriaWormScreen';

export const metadata: Metadata = {
  title: 'Auditoría WORM · SGL-UNSCH'
};

export default function AuditoriaPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="table" rows={10} />}>
      <AuditoriaWormScreen />
    </Suspense>
  );
}
