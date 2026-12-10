import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorScreen } from './ErrorScreen';
import { StateIllustration } from './motion/StateIllustration';
import type { SystemErrorCode } from './types';

const pushMock = vi.fn();
const backMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    back: backMock
  })
}));

describe('ErrorScreen & StateIllustration', () => {
  beforeEach(() => {
    pushMock.mockReset();
    backMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each<SystemErrorCode>([500, 502, 503, 504])(
    'muestra y permite copiar el traceId en error %s (RFC 9457)',
    async (code) => {
      const writeText = vi.fn(async () => {});
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText },
        configurable: true
      });

      render(<ErrorScreen code={code} traceId={`TRACE-${code}-XYZ`} />);

      expect(screen.getByText(`TRACE-${code}-XYZ`)).toBeInTheDocument();

      const copyBtn = screen.getByRole('button', {
        name: 'Copiar código de referencia'
      });
      await act(async () => {
        fireEvent.click(copyBtn);
      });

      expect(writeText).toHaveBeenCalledWith(`TRACE-${code}-XYZ`);
      expect(screen.getByRole('status')).toHaveTextContent('Código copiado');
    }
  );

  it.each<SystemErrorCode>([400, 401, 403, 404, 429])(
    'oculta el traceId en error cliente %s',
    (code) => {
      render(<ErrorScreen code={code} traceId="SECRET-TRACE-4XX" />);
      expect(screen.queryByText('SECRET-TRACE-4XX')).not.toBeInTheDocument();
      expect(
        screen.queryByText(/Detalle técnico para soporte/i)
      ).not.toBeInTheDocument();
    }
  );

  it('403 nunca enlaza a /login y mantiene el mensaje de sesión activa', () => {
    render(<ErrorScreen code={403} />);
    expect(screen.getByText(/Tu sesión sigue activa/i)).toBeInTheDocument();

    const homeBtn = screen.getByRole('button', { name: 'Volver al inicio' });
    fireEvent.click(homeBtn);
    expect(pushMock).toHaveBeenCalledWith('/');
    expect(pushMock).not.toHaveBeenCalledWith(expect.stringContaining('/login'));
    expect(screen.queryByRole('button', { name: /Iniciar sesión/i })).not.toBeInTheDocument();
  });

  it('401 sanitiza returnUrl: acepta /practicas y rechaza //evil.com o https://evil.com', () => {
    const { rerender } = render(<ErrorScreen code={401} returnUrl="/practicas" />);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(pushMock).toHaveBeenLastCalledWith('/login?returnUrl=%2Fpracticas');

    rerender(<ErrorScreen code={401} returnUrl="//evil.com" />);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(pushMock).toHaveBeenLastCalledWith('/login');

    rerender(<ErrorScreen code={401} returnUrl="https://evil.com/phish" />);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(pushMock).toHaveBeenLastCalledWith('/login');
  });

  it('429 deshabilita el reintento durante el countdown y lo habilita al llegar a 0', () => {
    vi.useFakeTimers();
    const onRetry = vi.fn();
    render(<ErrorScreen code={429} retryAfterSeconds={2} onRetry={onRetry} />);

    const btn = screen.getByRole('button', { name: 'Reintentar en 2s' });
    expect(btn).toBeDisabled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole('button', { name: 'Reintentar en 1s' })).toBeDisabled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    const enabledBtn = screen.getByRole('button', { name: 'Reintentar ahora' });
    expect(enabledBtn).toBeEnabled();
    fireEvent.click(enabledBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it.each<502 | 504>([502, 504])(
    '%s aplica backoff exponencial (2s -> 4s) cuando falla el sondeo',
    async (code) => {
      vi.useFakeTimers();
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response('Bad Gateway', { status: 502 }))
      );

      render(<ErrorScreen code={code} />);

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Reintentar ahora' }));
      });
      expect(screen.getByRole('button', { name: 'Reintentar en 2s' })).toBeDisabled();

      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(screen.getByRole('button', { name: 'Reintentar ahora' })).toBeEnabled();

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Reintentar ahora' }));
      });
      expect(screen.getByRole('button', { name: 'Reintentar en 4s' })).toBeDisabled();
    }
  );

  it('503 sondea /api/health al hacer clic en Comprobar disponibilidad', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ status: 'ok' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        })
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<ErrorScreen code={503} returnUrl="/activos" />);
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole('button', { name: 'Comprobar disponibilidad' })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/health', {
        method: 'GET',
        cache: 'no-store'
      });
      expect(pushMock).toHaveBeenCalledWith('/activos');
    });
  });

  it('StateIllustration renderiza data-motion-theme="brand" y aria-hidden="true"', () => {
    const { container } = render(<StateIllustration kind="500" />);
    const root = container.firstElementChild as HTMLElement | null;
    expect(root).not.toBeNull();
    expect(root).toHaveAttribute('data-motion-theme', 'brand');
    expect(root).toHaveAttribute('aria-hidden', 'true');
  });
});
