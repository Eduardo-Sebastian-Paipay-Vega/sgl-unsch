import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import { mockApi, setCsrfCookie } from '@/shared/api/test-utils';
import { getCurrentRole, setCurrentSession } from '@/shared/session/session-store';
import { SessionProvider, useSession } from './session-provider';

const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => '/activos'
}));

const PROFILE = {
  id: 'u-1',
  email: 'resplab@unsch.edu.pe',
  nombreCompleto: 'Responsable Lab 1',
  roles: ['RESPONSABLE_LAB'],
  scope: { laboratorioIds: ['lab-1'] },
  estadoCuenta: 'ACTIVO',
  estaActivo: true,
  version: 1
};

function Probe() {
  const { status, session, logout } = useSession();
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="rol">{session?.rol ?? '-'}</span>
      <button type="button" onClick={() => void logout()}>
        salir
      </button>
    </div>
  );
}

beforeEach(() => {
  replace.mockReset();
  setCurrentSession(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.cookie = 'sgl_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});

describe('SessionProvider (P04-2, PD-R02)', () => {
  it('TEST-SEC-04: toma el rol de GET /auth/me, no de la URL', async () => {
    window.history.replaceState(null, '', '/activos?rol=ADMIN');
    const { calls } = mockApi([{ method: 'GET', path: '/auth/me', body: PROFILE }]);
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>
    );
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('authenticated'));
    expect(screen.getByTestId('rol').textContent).toBe('RESPONSABLE_LAB');
    expect(getCurrentRole()).toBe('RESPONSABLE_LAB');
    expect(calls[0]!.url).toMatch(/\/api\/v1\/auth\/me$/);
  });

  it('TEST-SEC-05: sin sesión (401) redirige a /login con returnUrl', async () => {
    window.history.replaceState(null, '', '/activos');
    mockApi([{ method: 'GET', path: '/auth/me', status: 401, body: { code: 'UNAUTHORIZED', detail: 'Sin sesión' } }]);
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>
    );
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unauthenticated'));
    expect(replace).toHaveBeenCalledWith('/login?returnUrl=%2Factivos');
    expect(getCurrentRole()).toBeNull();
  });

  it('cerrar sesión llama a POST /auth/logout con CSRF y vuelve a /login', async () => {
    setCsrfCookie('tok-logout');
    const { calls } = mockApi([
      { method: 'GET', path: '/auth/me', body: PROFILE },
      { method: 'POST', path: '/auth/logout', body: { ok: true } }
    ]);
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>
    );
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('authenticated'));
    await act(async () => {
      screen.getByText('salir').click();
    });
    const logoutCall = calls.find((c) => c.url.endsWith('/auth/logout'));
    expect(logoutCall?.method).toBe('POST');
    expect(logoutCall?.headers.get('X-CSRF-Token')).toBe('tok-logout');
    expect(replace).toHaveBeenCalledWith('/login');
    expect(getCurrentRole()).toBeNull();
  });

  it('una cuenta sin rol canónico queda en estado de error, sin rol por defecto', async () => {
    mockApi([{ method: 'GET', path: '/auth/me', body: { ...PROFILE, roles: [] } }]);
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>
    );
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('error'));
    expect(screen.getByTestId('rol').textContent).toBe('-');
  });
});
