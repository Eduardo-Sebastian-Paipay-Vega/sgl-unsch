/**
 * SCR-037 · `/inventario-movil` — Inventario Móvil Offline-First (Terminal Kiosco).
 * RF-065 (Release 2) · CU-INV-65 · Roles: TECNICO, RESPONSABLE_LAB.
 *
 * Página delgada (Server Component): solo orquesta la ruta dentro del layout `(terminal)`.
 * `MobileInventoryScreen` persiste en IndexedDB (`adapters/offline-db.ts`), sincroniza por
 * lotes idempotentes (`adapters/mobile-inventory.adapter.ts`) y cubre los 5 estados de UI:
 * Ideal, Loading/Skeleton, Empty (sin base local / «Cámara lista para escanear etiquetas»),
 * Error + Reintentar (correlationId y Toast sticky; IndexedDB no disponible) y
 * Partial/Overflow (últimas 5 lecturas de N).
 */
import type { Metadata } from 'next';
import { MobileInventoryScreen } from '@/modules/assets/mobile-inventory';

export const metadata: Metadata = {
  title: 'Inventario móvil offline · SGL-UNSCH'
};

export default function InventarioMovilPage() {
  return <MobileInventoryScreen />;
}
