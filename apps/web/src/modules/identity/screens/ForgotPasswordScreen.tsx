'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { Card } from 'primereact/card';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { primeIcon } from '@/shared/components/prime-icon';
import { InstitutionEmblem } from '@/shared/components/institution-emblem';
import { useInstitution } from '@/shared/providers/institution-provider';
import { TurnstileWidget } from '@/shared/components/turnstile/TurnstileWidget';
import { identityAdapter, IdentityAdapterError } from '@/modules/identity/adapters/identity.adapter';

const EMAIL_RX = /^[^\s@]+@unsch\.edu\.pe$/i;

export function validarCorreoRecuperacion(valor: string): string | null {
  const limpio = valor.trim();
  if (!limpio) return 'El correo institucional es obligatorio.';
  if (!EMAIL_RX.test(limpio)) return 'Ingresa un correo institucional válido terminado en @unsch.edu.pe.';
  return null;
}

/**
 * `/recuperar-contrasena` — Solicitud de enlace de recuperación (RF-001, CHG-0008).
 * La API responde igual exista o no la cuenta; la pantalla nunca revela si el correo está registrado.
 */
export function ForgotPasswordScreen() {
  const { config } = useInstitution();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const turnstileRequired = process.env.NODE_ENV === 'production' || Boolean(siteKey);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileNonce, setTurnstileNonce] = useState(0);
  const clearTurnstileToken = useCallback(() => setTurnstileToken(''), []);

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<{ text: string; traceId?: string } | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending || (turnstileRequired && !turnstileToken)) return;
    const err = validarCorreoRecuperacion(email);
    setEmailError(err);
    if (err) return;
    setSending(true);
    setFailure(null);
    try {
      await identityAdapter.solicitarRecuperacion({ email, turnstileToken: turnstileToken || undefined });
      setSent(true);
    } catch (error) {
      const info = error instanceof IdentityAdapterError ? error : null;
      let text = 'No se pudo enviar la solicitud. Inténtalo de nuevo en unos minutos.';
      if (info?.statusCode === 429) {
        text = `Demasiados intentos. Espera ${info.retryAfterSeconds ?? 60} s antes de volver a intentar.`;
      } else if (info?.statusCode === 503) {
        text = 'La recuperación de contraseña no está disponible por ahora. Contacta con soporte.';
      } else if (info?.statusCode === 400 || info?.statusCode === 403) {
        text = 'No se pudo verificar la solicitud. Completa la verificación de seguridad e inténtalo otra vez.';
      }
      setFailure({ text, traceId: info?.traceId });
      if (turnstileRequired) {
        setTurnstileToken('');
        setTurnstileNonce((n) => n + 1);
      }
    } finally {
      setSending(false);
    }
  };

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
          <h1 className="font-heading text-2xl font-bold text-brand-primary m-0">Recuperar contraseña</h1>
          <p className="text-sm text-muted-foreground m-0">{config.systemName}</p>
        </header>

        {sent ? (
          <div role="status" aria-live="polite" className="space-y-4">
            <Message
              severity="success"
              className="w-full justify-start text-sm"
              text="Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva. Vence en 30 minutos."
            />
            <p className="m-0 text-xs text-muted-foreground">
              Revisa también la carpeta de spam. Si no llega en unos minutos, puedes solicitar otro enlace.
            </p>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-primary hover:underline"
            >
              Volver a iniciar sesión
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-5">
            <p className="m-0 text-sm text-muted-foreground">
              Escribe tu correo institucional y te enviaremos un enlace para crear una contraseña nueva.
            </p>
            {failure && (
              <div role="alert" aria-live="assertive" className="space-y-1">
                <Message severity="error" className="w-full justify-start text-xs" text={failure.text} />
                {failure.traceId && <p className="m-0 text-[11px] text-muted-foreground">Código de seguimiento: {failure.traceId}</p>}
              </div>
            )}
            <div className="space-y-1.5">
              <label htmlFor="recovery-email" className="block text-sm font-semibold text-foreground">
                Correo institucional
              </label>
              <InputText
                id="recovery-email"
                type="email"
                autoComplete="username"
                autoFocus
                placeholder="usuario@unsch.edu.pe"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(validarCorreoRecuperacion(e.target.value));
                }}
                onBlur={() => email.trim() && setEmailError(validarCorreoRecuperacion(email))}
                disabled={sending}
                invalid={Boolean(emailError)}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? 'recovery-email-error' : undefined}
                className="w-full h-11 text-base rounded-public-control"
              />
              {emailError && (
                <small id="recovery-email-error" role="alert" className="block text-xs text-utility-error font-medium">
                  {emailError}
                </small>
              )}
            </div>

            {siteKey && (
              <div role="group" aria-label="Verificación de seguridad" className="space-y-1">
                <TurnstileWidget
                  key={turnstileNonce}
                  siteKey={siteKey}
                  action="password-reset"
                  onToken={setTurnstileToken}
                  onExpire={clearTurnstileToken}
                />
                {!turnstileToken && (
                  <p className="m-0 text-xs text-muted-foreground">Completa la verificación de seguridad para continuar.</p>
                )}
              </div>
            )}
            {turnstileRequired && !siteKey && (
              <Message
                severity="error"
                className="w-full justify-start text-xs"
                text="Verificación de seguridad no configurada. Contacta con soporte."
              />
            )}

            <Button
              type="submit"
              label={sending ? 'Enviando…' : 'Enviar enlace'}
              icon={primeIcon('pi pi-envelope')}
              loading={sending}
              disabled={sending || (turnstileRequired && !turnstileToken)}
              aria-busy={sending}
              className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold rounded-public-control"
              pt={{ label: { className: 'flex-none' }, icon: { className: 'm-0' }, loadingIcon: { className: 'm-0' } }}
            />
            <div className="text-center">
              <Link href="/login" className="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-primary hover:underline">
                Volver a iniciar sesión
              </Link>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
