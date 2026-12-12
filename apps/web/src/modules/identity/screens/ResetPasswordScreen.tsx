'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from 'primereact/card';
import { Password } from 'primereact/password';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { primeIcon } from '@/shared/components/prime-icon';
import { InstitutionEmblem } from '@/shared/components/institution-emblem';
import { useInstitution } from '@/shared/providers/institution-provider';
import { identityAdapter, IdentityAdapterError } from '@/modules/identity/adapters/identity.adapter';

/** Misma regla que la API (10–128 caracteres) más mayúscula y número, como en el login. */
export function validarContrasenaNueva(valor: string): string | null {
  if (!valor) return 'La contraseña nueva es obligatoria.';
  if (valor.length < 10) return 'Debe tener al menos 10 caracteres.';
  if (valor.length > 128) return 'No puede superar los 128 caracteres.';
  if (!/[A-Z]/.test(valor) || !/[0-9]/.test(valor)) return 'Debe incluir al menos 1 letra mayúscula y 1 número.';
  return null;
}

/** Lee `#token=…` del enlace del correo y lo quita de la barra de direcciones. */
export function leerTokenDeEnlace(hash: string): string {
  const match = /(?:^#|&)token=([A-Za-z0-9_-]+)/.exec(hash);
  return match?.[1] ?? '';
}

/**
 * `/restablecer-contrasena#token=…` — Fija la contraseña nueva con el token recibido por correo (RF-001, CHG-0008).
 * El token viaja en el fragmento (no llega a registros del servidor) y se borra de la URL al leerlo.
 */
export function ResetPasswordScreen() {
  const { config } = useInstitution();
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [failure, setFailure] = useState<{ text: string; expired?: boolean; traceId?: string } | null>(null);

  useEffect(() => {
    setToken(leerTokenDeEnlace(window.location.hash));
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const validateConfirm = (value: string, base = password) => (value !== base ? 'Las contraseñas no coinciden.' : null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending || !token) return;
    const pErr = validarContrasenaNueva(password);
    const cErr = validateConfirm(confirm);
    setPasswordError(pErr);
    setConfirmError(cErr);
    if (pErr || cErr) return;
    setSending(true);
    setFailure(null);
    try {
      await identityAdapter.restablecerContrasena({ token, newPassword: password });
      setDone(true);
    } catch (error) {
      const info = error instanceof IdentityAdapterError ? error : null;
      if (info?.code === 'RESET_TOKEN_INVALID') {
        setFailure({ text: 'El enlace no es válido o ya venció. Solicita uno nuevo.', expired: true, traceId: info.traceId });
      } else if (info?.statusCode === 429) {
        setFailure({ text: `Demasiados intentos. Espera ${info.retryAfterSeconds ?? 60} s antes de volver a intentar.`, traceId: info.traceId });
      } else {
        setFailure({ text: 'No se pudo cambiar la contraseña. Inténtalo de nuevo.', traceId: info?.traceId });
      }
    } finally {
      setSending(false);
    }
  };

  const sinEnlace = token === '' || (failure?.expired ?? false);

  return (
    <div className="flex w-full flex-col items-center">
      <Card
        className="public-card w-[92vw] max-w-[440px] border border-public-hairline bg-card text-foreground"
        pt={{ body: { className: 'p-6 sm:px-8 sm:py-7' }, content: { className: 'p-0 space-y-5' } }}
      >
        <header className="text-center space-y-1.5">
          <div className="h-16 w-14 mx-auto mb-2 flex items-center justify-center" aria-hidden="true">
            <InstitutionEmblem />
          </div>
          <h1 className="font-heading text-2xl font-bold text-brand-primary m-0">Crear contraseña nueva</h1>
          <p className="text-sm text-muted-foreground m-0">{config.systemName}</p>
        </header>

        {done ? (
          <div role="status" aria-live="polite" className="space-y-4">
            <Message
              severity="success"
              className="w-full justify-start text-sm"
              text="Tu contraseña se cambió. Por seguridad se cerraron todas tus sesiones abiertas."
            />
            <Link href="/login" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-primary hover:underline">
              Iniciar sesión
            </Link>
          </div>
        ) : sinEnlace ? (
          <div role="alert" className="space-y-4">
            <Message
              severity="warn"
              className="w-full justify-start text-sm"
              text={failure?.text ?? 'Este enlace no es válido. Solicita uno nuevo desde la pantalla de recuperación.'}
            />
            {failure?.traceId && <p className="m-0 text-[11px] text-muted-foreground">Código de seguimiento: {failure.traceId}</p>}
            <Link
              href="/recuperar-contrasena"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-primary hover:underline"
            >
              Solicitar un enlace nuevo
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-5">
            {failure && (
              <div role="alert" aria-live="assertive" className="space-y-1">
                <Message severity="error" className="w-full justify-start text-xs" text={failure.text} />
                {failure.traceId && <p className="m-0 text-[11px] text-muted-foreground">Código de seguimiento: {failure.traceId}</p>}
              </div>
            )}
            <div className="space-y-1.5">
              <label htmlFor="new-password" className="block text-sm font-semibold text-foreground">
                Contraseña nueva
              </label>
              <Password
                inputId="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError(validarContrasenaNueva(e.target.value));
                  if (confirmError) setConfirmError(validateConfirm(confirm, e.target.value));
                }}
                onBlur={() => password && setPasswordError(validarContrasenaNueva(password))}
                toggleMask
                feedback={false}
                autoComplete="new-password"
                disabled={sending}
                invalid={Boolean(passwordError)}
                aria-invalid={Boolean(passwordError)}
                aria-describedby="new-password-help"
                className="w-full"
                inputClassName="w-full h-11 text-base rounded-public-control"
                pt={{ root: { className: 'w-full' } }}
              />
              <small id="new-password-help" className="block text-xs text-muted-foreground">
                Mínimo 10 caracteres, con al menos 1 mayúscula y 1 número.
              </small>
              {passwordError && (
                <small role="alert" className="block text-xs text-utility-error font-medium">
                  {passwordError}
                </small>
              )}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="confirm-password" className="block text-sm font-semibold text-foreground">
                Repite la contraseña
              </label>
              <Password
                inputId="confirm-password"
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value);
                  if (confirmError) setConfirmError(validateConfirm(e.target.value));
                }}
                onBlur={() => confirm && setConfirmError(validateConfirm(confirm))}
                toggleMask
                feedback={false}
                autoComplete="new-password"
                disabled={sending}
                invalid={Boolean(confirmError)}
                aria-invalid={Boolean(confirmError)}
                className="w-full"
                inputClassName="w-full h-11 text-base rounded-public-control"
                pt={{ root: { className: 'w-full' } }}
              />
              {confirmError && (
                <small role="alert" className="block text-xs text-utility-error font-medium">
                  {confirmError}
                </small>
              )}
            </div>
            <Button
              type="submit"
              label={sending ? 'Guardando…' : 'Cambiar contraseña'}
              icon={primeIcon('pi pi-lock')}
              loading={sending}
              disabled={sending || token === null}
              aria-busy={sending}
              className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold rounded-public-control"
              pt={{ label: { className: 'flex-none' }, icon: { className: 'm-0' }, loadingIcon: { className: 'm-0' } }}
            />
          </form>
        )}
      </Card>
    </div>
  );
}
