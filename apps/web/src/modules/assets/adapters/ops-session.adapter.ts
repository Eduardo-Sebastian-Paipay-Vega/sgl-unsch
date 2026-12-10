/**
 * Contexto de sesión (rol RBAC) para las pantallas del Lote 3 de M2
 * (SCR-012..016, SCR-037). Fuente: la sesión real que `SessionProvider` carga con
 * `GET /api/v1/auth/me` en `@/shared/session/session-store`. El rol solo decide qué
 * acciones se muestran: la autorización real la aplica la API (`DynamicRbacGuard`).
 *
 * Catálogo cerrado de 4 roles (PLAN_MAESTRO §VI, decisión P-03).
 */
import { getCurrentSession } from '@/shared/session/session-store';

export type RolOps = 'ADMIN' | 'RESPONSABLE_FACULTAD' | 'RESPONSABLE_LAB' | 'TECNICO';

export const ROLES_OPS: readonly RolOps[] = [
  'ADMIN',
  'RESPONSABLE_FACULTAD',
  'RESPONSABLE_LAB',
  'TECNICO'
] as const;

export interface SesionOpsDTO {
  rol: RolOps;
  nombre: string;
}

const NOMBRES: Record<RolOps, string> = {
  ADMIN: 'Control Patrimonial (ADMIN)',
  RESPONSABLE_FACULTAD: 'Responsable de Facultad',
  RESPONSABLE_LAB: 'Responsable de Laboratorio',
  TECNICO: 'Técnico de Soporte'
};

/**
 * Rol vigente de la sesión real. Si aún no hay sesión cargada se usa `TECNICO`
 * (mínimo privilegio). El parámetro se conserva por compatibilidad de firma y ya no
 * se usa: el rol nunca se toma de la URL ni de un valor por defecto privilegiado.
 */
export function obtenerSesionOps(_fallback: RolOps = 'TECNICO'): SesionOpsDTO {
  const session = getCurrentSession();
  const rol: RolOps = session?.rol ?? 'TECNICO';
  return { rol, nombre: session?.usuario.nombreCompleto || NOMBRES[rol] };
}
