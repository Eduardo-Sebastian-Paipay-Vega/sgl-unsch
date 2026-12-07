/**
 * SCR-015 · `/insumos` — Kardex de Insumos (PEPS), Residuos Peligrosos (RESPEL) y RAEE.
 * RF-078 (MVP) · RF-081 (R2) · RF-086 (R2) · CU-ACT-78, CU-ACT-81, CU-ACT-86.
 * Roles: RESPONSABLE_LAB; ADMIN en consulta y custodia (RF-086).
 *
 * Página delgada (Server Component): solo orquesta la ruta. La pantalla cliente
 * `SuppliesScreen` cubre los 5 estados de UI: Ideal, Loading/Skeleton, Empty
 * (primer uso y sin resultados), Error + Reintentar (correlationId y Toast sticky)
 * y Partial/Overflow. Datos vía adaptador Frontend-First (`supplies-kardex.adapter`).
 * Especificación: docs/frontend/pantallas/insumos/00_relacional.md y 01_frontend.md.
 */
import type { Metadata } from 'next';
import { SuppliesScreen } from '@/modules/assets/supplies/SuppliesScreen';

export const metadata: Metadata = {
  title: 'Kardex de insumos, RESPEL y RAEE | SGL-UNSCH'
};

export default function InsumosPage() {
  return <SuppliesScreen />;
}
