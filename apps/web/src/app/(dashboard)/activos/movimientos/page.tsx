/**
 * SCR-013 · `/activos/movimientos` — Traslados, Bajas Patrimoniales y Préstamos Externos.
 * RF-042 (R2) · RF-043 (R2) · RF-048 (R3 · P-09) · CU-ACT-42, CU-ACT-43, CU-ACT-48.
 *
 * Página delgada (Server Component): solo orquesta la ruta. La pantalla cliente
 * `MovementsScreen` cubre los 5 estados de UI: Ideal, Loading/Skeleton, Empty
 * (primer uso y sin resultados), Error + Reintentar (correlationId y Toast sticky)
 * y Partial/Overflow (Tooltip + paginación servidor). Datos vía `assetsOpsAdapter`.
 */
import type { Metadata } from 'next';
import { MovementsScreen } from '@/modules/assets/movements';

export const metadata: Metadata = {
  title: 'Movimientos patrimoniales · SGL-UNSCH'
};

export default function ActivosMovimientosPage() {
  return <MovementsScreen />;
}
