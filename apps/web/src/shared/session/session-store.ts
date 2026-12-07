/**
 * Sesión autenticada en memoria del cliente (fuente: `GET /api/v1/auth/me`).
 *
 * La cookie `sgl_sid` es HttpOnly: el cliente nunca la lee. Este almacén solo guarda el
 * perfil que devuelve la API para que la UI (sidebar, visibilidad de acciones) y los
 * adaptadores sepan el rol activo. El rol es informativo: toda autorización real la
 * decide `DynamicRbacGuard` en la API (ASVS V4).
 */
import type { UserProfileDto, UserScope } from '@sgl-unsch/contracts';

export type SessionRole = 'ADMIN' | 'RESPONSABLE_FACULTAD' | 'RESPONSABLE_LAB' | 'TECNICO';

/** Prioridad para elegir el rol activo cuando la cuenta tiene varios. */
const ROLE_PRIORITY: readonly SessionRole[] = ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO'];

export interface SessionSnapshot {
  usuario: UserProfileDto;
  /** Rol activo (el de mayor prioridad entre los asignados). */
  rol: SessionRole;
  roles: SessionRole[];
  scope: UserScope;
}

type Listener = (session: SessionSnapshot | null) => void;

let current: SessionSnapshot | null = null;
const listeners = new Set<Listener>();

export function pickActiveRole(roles: readonly string[]): SessionRole | null {
  return ROLE_PRIORITY.find((r) => roles.includes(r)) ?? null;
}

export function toSessionSnapshot(usuario: UserProfileDto): SessionSnapshot | null {
  const roles = ROLE_PRIORITY.filter((r) => (usuario.roles as string[]).includes(r));
  const rol = pickActiveRole(roles);
  if (!rol) return null;
  return { usuario, rol, roles, scope: usuario.scope ?? {} };
}

export function setCurrentSession(session: SessionSnapshot | null): void {
  current = session;
  listeners.forEach((l) => l(current));
}

export function getCurrentSession(): SessionSnapshot | null {
  return current;
}

/** Rol activo de la sesión real; `null` si aún no se cargó `/auth/me`. */
export function getCurrentRole(): SessionRole | null {
  return current?.rol ?? null;
}

export function subscribeSession(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
