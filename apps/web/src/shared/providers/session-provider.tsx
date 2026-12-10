'use client';

/**
 * Proveedor de sesión del área autenticada (PD-R02): obtiene el perfil real con
 * `GET /api/v1/auth/me` y expone usuario, rol activo y ámbito. Sin sesión válida (401)
 * redirige a `/login?returnUrl=…`. Cierra sesión con `POST /api/v1/auth/logout`.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { UserProfileDto } from '@sgl-unsch/contracts';
import { ApiClientError, apiFetch, setCsrfToken } from '@/shared/api/client';
import {
  setCurrentSession,
  toSessionSnapshot,
  type SessionSnapshot
} from '@/shared/session/session-store';

export type SessionStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'error';

export interface SessionContextValue {
  status: SessionStatus;
  session: SessionSnapshot | null;
  error: string | null;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function loginUrlFor(pathname: string, search = ''): string {
  return `/login?returnUrl=${encodeURIComponent(`${pathname}${search}`)}`;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [session, setSession] = useState<SessionSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const redirectToLogin = useCallback(() => {
    const search = typeof window !== 'undefined' ? window.location.search : '';
    router.replace(loginUrlFor(pathname ?? '/inicio', search));
  }, [pathname, router]);

  const refresh = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const res = await apiFetch<UserProfileDto>('/auth/me', { skipAuthRedirect: true });
      const snapshot = toSessionSnapshot(res.data);
      if (!snapshot) {
        setCurrentSession(null);
        setSession(null);
        setStatus('error');
        setError('Tu cuenta no tiene un rol habilitado en el sistema.');
        return;
      }
      setCurrentSession(snapshot);
      setSession(snapshot);
      setStatus('authenticated');
    } catch (err) {
      setCurrentSession(null);
      setSession(null);
      if (err instanceof ApiClientError && err.statusCode === 401) {
        setStatus('unauthenticated');
        redirectToLogin();
        return;
      }
      setStatus('error');
      setError(err instanceof Error ? err.message : 'No se pudo verificar la sesión.');
    }
  }, [redirectToLogin]);

  const logout = useCallback(async () => {
    try {
      await apiFetch<{ ok: true }>('/auth/logout', { method: 'POST', skipAuthRedirect: true });
    } catch {
      // La sesión local se descarta igualmente; la API invalida `sgl_sid` si llegó la petición.
    }
    setCsrfToken(null);
    setCurrentSession(null);
    setSession(null);
    setStatus('unauthenticated');
    router.replace('/login');
  }, [router]);

  useEffect(() => {
    void refresh();
    // Solo al montar el área autenticada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({ status, session, error, refresh, logout }),
    [error, logout, refresh, session, status]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession debe usarse dentro de <SessionProvider>.');
  }
  return ctx;
}
