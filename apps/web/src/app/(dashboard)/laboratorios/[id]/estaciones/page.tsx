/**
 * SCR-016 `/laboratorios/[id]/estaciones` — Estaciones de trabajo y telemetría por
 * computadora (RF-056 MVP · RF-053 R3 · CU-ACT-56, CU-ACT-53 · roles ADMIN,
 * RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO).
 *
 * Página delgada (server component): solo orquesta la ruta y entrega el `id`
 * de la sala. La pantalla cliente cubre los 5 estados de UI: Ideal (con polling
 * cada 30 s), Loading/Skeleton (KPIs + grilla), Empty (sala sin estaciones y sin
 * resultados por filtro), Error con ErrorPanel + Reintentar + correlationId (y
 * Toast sticky; 404 si la sala no existe) y Partial/Overflow (ellipsis + Tooltip).
 * Datos: adaptador Frontend-First `workstations-telemetry.adapter.ts`.
 */
import type { Metadata } from 'next';
import { WorkstationsScreen } from '@/modules/assets/workstations';

export const metadata: Metadata = {
  title: 'Estaciones y telemetría · SGL-UNSCH'
};

export default async function LaboratorioEstacionesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WorkstationsScreen laboratorioId={decodeURIComponent(id)} />;
}
