import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const solicitarRecuperacion = vi.fn();
const restablecerContrasena = vi.fn();

vi.mock('@/shared/providers/institution-provider', () => ({
  useInstitution: () => ({ config: { systemName: 'SGL-UNSCH', contactEmail: 'soporte@unsch.edu.pe' } })
}));
vi.mock('@/shared/components/institution-emblem', () => ({ InstitutionEmblem: () => null }));
vi.mock('@/shared/components/turnstile/TurnstileWidget', () => ({ TurnstileWidget: () => null }));
vi.mock('@/modules/identity/adapters/identity.adapter', async () => {
  class IdentityAdapterError extends Error {
    constructor(
      message: string,
      public statusCode = 500,
      public traceId = 'TRC-1',
      options?: { code?: string; retryAfterSeconds?: number }
    ) {
      super(message);
      this.code = options?.code ?? 'ERROR';
      this.retryAfterSeconds = options?.retryAfterSeconds;
    }
    code: string;
    retryAfterSeconds?: number;
  }
  return {
    IdentityAdapterError,
    identityAdapter: {
      solicitarRecuperacion: (...a: unknown[]) => solicitarRecuperacion(...a),
      restablecerContrasena: (...a: unknown[]) => restablecerContrasena(...a)
    }
  };
});

import { IdentityAdapterError } from '@/modules/identity/adapters/identity.adapter';
import { ForgotPasswordScreen, validarCorreoRecuperacion } from './ForgotPasswordScreen';
import { ResetPasswordScreen, leerTokenDeEnlace, validarContrasenaNueva } from './ResetPasswordScreen';

const TOKEN = 'abcdefghijklmnopqrstuvwxyz0123456789_-AB';

beforeEach(() => {
  solicitarRecuperacion.mockReset();
  restablecerContrasena.mockReset();
  window.history.replaceState(null, '', '/');
});

describe('validadores', () => {
  it('correo institucional', () => {
    expect(validarCorreoRecuperacion('')).toMatch(/obligatorio/);
    expect(validarCorreoRecuperacion('a@gmail.com')).toMatch(/@unsch\.edu\.pe/);
    expect(validarCorreoRecuperacion('a@unsch.edu.pe')).toBeNull();
  });
  it('contraseña nueva', () => {
    expect(validarContrasenaNueva('Corta1')).toMatch(/10 caracteres/);
    expect(validarContrasenaNueva('todominusculas1')).toMatch(/mayúscula/);
    expect(validarContrasenaNueva('ContrasenaLarga1')).toBeNull();
  });
  it('lee el token del fragmento', () => {
    expect(leerTokenDeEnlace(`#token=${TOKEN}`)).toBe(TOKEN);
    expect(leerTokenDeEnlace('#otra=1')).toBe('');
    expect(leerTokenDeEnlace('')).toBe('');
  });
});

describe('Olvidé mi contraseña', () => {
  it('rechaza un correo que no es institucional sin llamar a la API', async () => {
    render(<ForgotPasswordScreen />);
    fireEvent.change(screen.getByLabelText('Correo institucional'), { target: { value: 'x@gmail.com' } });
    fireEvent.click(screen.getByRole('button', { name: /enviar enlace/i }));
    expect(await screen.findByText(/terminado en @unsch\.edu\.pe/)).toBeInTheDocument();
    expect(solicitarRecuperacion).not.toHaveBeenCalled();
  });

  it('muestra el mensaje neutro tras enviar', async () => {
    solicitarRecuperacion.mockResolvedValue(undefined);
    render(<ForgotPasswordScreen />);
    fireEvent.change(screen.getByLabelText('Correo institucional'), { target: { value: 'ana@unsch.edu.pe' } });
    fireEvent.click(screen.getByRole('button', { name: /enviar enlace/i }));
    expect(await screen.findByText(/Si el correo está registrado/)).toBeInTheDocument();
    expect(solicitarRecuperacion).toHaveBeenCalledWith(expect.objectContaining({ email: 'ana@unsch.edu.pe' }));
  });

  it('avisa cuando el servidor limita los intentos', async () => {
    solicitarRecuperacion.mockRejectedValue(new IdentityAdapterError('rate', 429, 'TRC-9', { retryAfterSeconds: 30 }));
    render(<ForgotPasswordScreen />);
    fireEvent.change(screen.getByLabelText('Correo institucional'), { target: { value: 'ana@unsch.edu.pe' } });
    fireEvent.click(screen.getByRole('button', { name: /enviar enlace/i }));
    expect(await screen.findByText(/Espera 30 s/)).toBeInTheDocument();
  });
});

describe('Crear contraseña nueva', () => {
  it('sin token en el enlace ofrece pedir uno nuevo', async () => {
    render(<ResetPasswordScreen />);
    expect(await screen.findByText(/no es válido/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /solicitar un enlace nuevo/i })).toHaveAttribute('href', '/recuperar-contrasena');
  });

  it('lee el token, lo quita de la URL y cambia la contraseña', async () => {
    window.history.replaceState(null, '', `/restablecer-contrasena#token=${TOKEN}`);
    restablecerContrasena.mockResolvedValue(undefined);
    render(<ResetPasswordScreen />);
    const [nueva, repite] = await screen.findAllByLabelText(/contraseña|Repite/i, { selector: 'input' });
    fireEvent.change(nueva, { target: { value: 'ContrasenaLarga1' } });
    fireEvent.change(repite, { target: { value: 'ContrasenaLarga1' } });
    fireEvent.click(screen.getByRole('button', { name: /cambiar contraseña/i }));
    expect(await screen.findByText(/se cerraron todas tus sesiones/)).toBeInTheDocument();
    expect(restablecerContrasena).toHaveBeenCalledWith({ token: TOKEN, newPassword: 'ContrasenaLarga1' });
    expect(window.location.hash).toBe('');
  });

  it('no envía si las contraseñas no coinciden', async () => {
    window.history.replaceState(null, '', `/restablecer-contrasena#token=${TOKEN}`);
    render(<ResetPasswordScreen />);
    const [nueva, repite] = await screen.findAllByLabelText(/contraseña|Repite/i, { selector: 'input' });
    fireEvent.change(nueva, { target: { value: 'ContrasenaLarga1' } });
    fireEvent.change(repite, { target: { value: 'OtraContrasena2' } });
    fireEvent.click(screen.getByRole('button', { name: /cambiar contraseña/i }));
    expect(await screen.findByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(restablecerContrasena).not.toHaveBeenCalled();
  });

  it('un enlace vencido muestra cómo pedir otro', async () => {
    window.history.replaceState(null, '', `/restablecer-contrasena#token=${TOKEN}`);
    restablecerContrasena.mockRejectedValue(new IdentityAdapterError('x', 400, 'TRC-2', { code: 'RESET_TOKEN_INVALID' }));
    render(<ResetPasswordScreen />);
    const [nueva, repite] = await screen.findAllByLabelText(/contraseña|Repite/i, { selector: 'input' });
    fireEvent.change(nueva, { target: { value: 'ContrasenaLarga1' } });
    fireEvent.change(repite, { target: { value: 'ContrasenaLarga1' } });
    fireEvent.click(screen.getByRole('button', { name: /cambiar contraseña/i }));
    await waitFor(() => expect(screen.getByText(/ya venció/)).toBeInTheDocument());
    expect(screen.getByRole('link', { name: /solicitar un enlace nuevo/i })).toBeInTheDocument();
  });
});
