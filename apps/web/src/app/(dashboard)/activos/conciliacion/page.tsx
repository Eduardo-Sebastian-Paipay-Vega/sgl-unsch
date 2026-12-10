/**
 * SCR-012 · Reconciliación Patrimonial Institucional (Directiva MEF)
 * Ruta: /activos/conciliacion · Módulo M2 assets · RF-069 (MVP), RF-049 (R2) · CU-INV-69, CU-INV-49.
 *
 * Orquestador de ruta (server component). La pantalla cliente
 * `ReconciliationScreen` cubre los 5 estados UI: Ideal, Loading/Skeleton,
 * Empty (sin conteo cargado / sin discrepancias), Error con Reintentar y
 * correlationId (Toast sticky) y Partial/Overflow (Tooltip + paginación de servidor).
 * Datos: API real (`/api/v1/patrimonio/*` e `/api/v1/inventario/*`) vía `assets-ops.adapter.ts`. RBAC: solo ADMIN.
 */
import type { Metadata } from 'next';
import { ReconciliationScreen } from '@/modules/assets/reconciliation';

export const metadata: Metadata = {
  title: 'Conciliación patrimonial MEF · SGL-UNSCH'
};

export default function ConciliacionPage() {
  return <ReconciliationScreen />;
}
