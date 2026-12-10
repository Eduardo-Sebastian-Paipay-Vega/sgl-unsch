/**
 * SCR-014 `/contratos-licencias` — Garantías, contratos de soporte y licencias de
 * software (RF-066, RF-067 · Release 2 · CU-ACT-66, CU-ACT-67 · roles ADMIN, TECNICO).
 *
 * Página delgada (server component): solo orquesta la ruta. La pantalla cliente
 * cubre los 5 estados de UI: Ideal, Loading/Skeleton (3 alertas + 6 filas),
 * Empty (primer uso y sin resultados), Error con ErrorPanel + Reintentar +
 * correlationId (y Toast sticky) y Partial/Overflow (ellipsis + Tooltip).
 * Datos: adaptador Frontend-First `contracts-licenses.adapter.ts`.
 */
import type { Metadata } from 'next';
import { ContractsLicensesScreen } from '@/modules/assets/contracts';

export const metadata: Metadata = {
  title: 'Contratos y licencias · SGL-UNSCH'
};

export default function ContratosLicenciasPage() {
  return <ContractsLicensesScreen />;
}
