'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card } from 'primereact/card';
import { InputText } from 'primereact/inputtext';
import { FloatLabel } from 'primereact/floatlabel';
import { Password } from 'primereact/password';
import { Checkbox, type CheckboxChangeEvent } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import { Skeleton } from 'primereact/skeleton';
import { useInstitution } from '@/shared/providers/institution-provider';
import { ThemeToggle } from '@/shared/components/theme-toggle';
import {
  identityAdapter,
  IdentityAdapterError
} from '@/modules/identity/adapters/identity.adapter';

/**
 * SCR-003 (`/login`) — Inicio de Sesión Institucional (RF-001, CU-AUT-01).
 * Implementa todos los componentes CMP-001..CMP-006 de `docs/frontend/pantallas/login/01_frontend.md`
 * con PrimeReact 10.9.9, validación onBlur + re-validación onChange tras error,
 * preservación del correo ante fallo, 1 solo Button primario con loading anti-double-submit,
 * Toast sticky: true y los 5 estados UI (Ideal, Loading/Skeleton, Empty, Error, Overflow).
 */
function LoginContent() {
  const { config } = useInstitution();
  const router = useRouter();
  const searchParams = useSearchParams();
  const toastRef = useRef<Toast>(null);

  const rawReturnUrl = searchParams.get('returnUrl');
  const safeReturnUrl =
    rawReturnUrl && rawReturnUrl.startsWith('/') && !rawReturnUrl.startsWith('//')
      ? rawReturnUrl
      : null;

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [rememberMe, setRememberMe] = useState<boolean>(false);

  const [emailTouched, setEmailTouched] = useState<boolean>(false);
  const [passwordTouched, setPasswordTouched] = useState<boolean>(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSkeletonPreview, setIsSkeletonPreview] = useState<boolean>(false);
  const [lockCountdown, setLockCountdown] = useState<number>(0);

  const [inlineFeedback, setInlineFeedback] = useState<{
    severity: 'error' | 'warn' | 'info' | 'success';
    text: string;
    traceId?: string;
    canRetry?: boolean;
  } | null>(null);

  // Temporizador regresivo cuando hay bloqueo 429 (RN-SEG-03 tras 5 intentos)
  useEffect(() => {
    if (lockCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setLockCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockCountdown]);

  const validateEmail = useCallback((val: string): string | null => {
    const clean = val.trim().toLowerCase();
    if (!clean) {
      return 'El correo institucional es obligatorio.';
    }
    const emailRx = /^[^\s@]+@unsch\.edu\.pe$/i;
    if (!emailRx.test(clean)) {
      return 'Ingresa un correo institucional válido terminado en @unsch.edu.pe.';
    }
    return null;
  }, []);

  const validatePassword = useCallback((val: string): string | null => {
    if (!val) {
      return 'La contraseña es obligatoria.';
    }
    if (val.length < 8) {
      return 'La contraseña debe tener al menos 8 caracteres.';
    }
    if (!/[A-Z]/.test(val) || !/[0-9]/.test(val)) {
      return 'Debe incluir al menos 1 letra mayúscula y 1 número.';
    }
    return null;
  }, []);

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setEmail(next);
    if (emailTouched || emailError) {
      setEmailError(validateEmail(next));
    }
  };

  const handleEmailBlur = () => {
    setEmailTouched(true);
    setEmailError(validateEmail(email));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setPassword(next);
    if (passwordTouched || passwordError) {
      setPasswordError(validatePassword(next));
    }
  };

  const handlePasswordBlur = () => {
    setPasswordTouched(true);
    setPasswordError(validatePassword(password));
  };

  const ejecutarAutenticacion = async (simulateStatus?: 200 | 401 | 403 | 429 | 500) => {
    if (isSubmitting || lockCountdown > 0) return;

    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    setEmailTouched(true);
    setPasswordTouched(true);
    setEmailError(eErr);
    setPasswordError(pErr);

    if (eErr || pErr) {
      return;
    }

    setIsSubmitting(true);
    setInlineFeedback(null);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      setEmail(normalizedEmail);

      const session = await identityAdapter.autenticar(
        {
          email: normalizedEmail,
          password,
          remember_me: rememberMe
        },
        {
          returnUrl: safeReturnUrl,
          simulateStatus
        }
      );

      setInlineFeedback({
        severity: 'success',
        text: `Sesión autenticada (${session.usuario.rol}). Redirigiendo a ${session.redirectTo}...`
      });

      router.push(session.redirectTo);
    } catch (err) {
      // Preservar siempre el correo ingresado ante error 401/403/429/500
      if (err instanceof IdentityAdapterError) {
        if (err.statusCode === 429) {
          const seconds = err.retryAfterSeconds ?? 60;
          setLockCountdown(seconds);
          setInlineFeedback({
            severity: 'warn',
            text: `${err.message} Podrás volver a intentar en ${seconds}s.`,
            traceId: err.traceId
          });
          toastRef.current?.show({
            severity: 'warn',
            summary: 'Bloqueo preventivo RN-SEG-03',
            detail: `${err.message} (${err.traceId})`,
            sticky: true
          });
        } else if (err.statusCode === 403) {
          setInlineFeedback({
            severity: 'error',
            text: err.message,
            traceId: err.traceId
          });
        } else if (err.statusCode === 500) {
          setInlineFeedback({
            severity: 'error',
            text: `${err.message} (${err.traceId})`,
            traceId: err.traceId,
            canRetry: true
          });
          toastRef.current?.show({
            severity: 'error',
            summary: 'Error de red o servicio de identidad',
            detail: `${err.message} — Trace ID: ${err.traceId}`,
            sticky: true
          });
        } else {
          setInlineFeedback({
            severity: 'error',
            text: err.message,
            traceId: err.traceId
          });
        }
      } else {
        const fallbackMsg = 'Error inesperado al verificar las credenciales institucionales.';
        setInlineFeedback({
          severity: 'error',
          text: fallbackMsg,
          traceId: 'TRC-AUT-500-GEN',
          canRetry: true
        });
        toastRef.current?.show({
          severity: 'error',
          summary: 'Error de autenticación',
          detail: fallbackMsg,
          sticky: true
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void ejecutarAutenticacion();
  };

  const isLocked = lockCountdown > 0;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-brand-header relative">
      <ThemeToggle variant="icon" tone="on-brand" className="fixed top-4 right-4 z-20" />
      <Toast ref={toastRef} position="top-right" />

      {/* CMP-001: AuthCard (Tarjeta centrada max-w-[440px], 92vw en móvil, superficie marfil y borde dorado) */}
      <Card
        className="w-[92vw] max-w-[440px] rounded-2xl shadow-elevated border border-brand-accent/40 bg-soft text-foreground"
        pt={{
          body: { className: 'p-6 sm:p-8' },
          content: { className: 'p-0 space-y-6' }
        }}
      >
        {/* Encabezado institucional con escudo / sigla y único <h1> */}
        <header className="text-center space-y-2">
          <div
            className="w-12 h-12 mx-auto rounded-full bg-brand-primary text-primary-foreground border-2 border-brand-accent flex items-center justify-center font-bold text-sm shadow-sm"
            aria-hidden="true"
          >
            {config.acronym}
          </div>
          <h1 className="font-heading text-2xl font-bold text-brand-primary m-0">
            Iniciar Sesión — SGL UNSCH
          </h1>
          <p className="text-xs text-muted-foreground m-0">
            {config.systemName} · Acceso exclusivo para operadores autorizados
          </p>
        </header>

        {/* Aviso de redirección interna segura (?returnUrl=) */}
        {safeReturnUrl && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-border bg-card p-3 text-xs text-muted-foreground"
          >
            Tras autenticarte continuarás hacia:{' '}
            <code className="font-mono font-semibold text-brand-primary break-all">
              {safeReturnUrl}
            </code>
          </div>
        )}

        {/* Estado Loading/Skeleton o Formulario Ideal */}
        {isSkeletonPreview ? (
          <div aria-busy="true" aria-live="polite" className="space-y-4 py-2">
            <Skeleton width="100%" height="2.75rem" borderRadius="12px" />
            <Skeleton width="100%" height="2.75rem" borderRadius="12px" />
            <Skeleton width="60%" height="1.25rem" borderRadius="6px" />
            <Skeleton width="100%" height="2.75rem" borderRadius="12px" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            {/* CMP-006: FeedbackAlert (Message inline persistente) */}
            {inlineFeedback && (
              <div role="alert" aria-live="assertive" className="space-y-2">
                <Message
                  severity={inlineFeedback.severity}
                  className="w-full justify-start text-xs"
                  text={
                    isLocked
                      ? `Cuenta bloqueada por seguridad (RN-SEG-03). Espera ${lockCountdown}s antes de reintentar.`
                      : inlineFeedback.text
                  }
                />
                {inlineFeedback.canRetry && (
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      label="Reintentar envío"
                      icon={primeIcon('pi pi-refresh')}
                      size="small"
                      outlined
                      severity="secondary"
                      className="min-h-[40px] text-xs"
                      onClick={() => void ejecutarAutenticacion(200)}
                    />
                  </div>
                )}
              </div>
            )}

            {/* CMP-002: IdentifierInput (InputText + FloatLabel) */}
            <div className="pt-1">
              <FloatLabel>
                <InputText
                  id="email"
                  type="email"
                  autoComplete="username"
                  autoFocus
                  value={email}
                  onChange={handleEmailChange}
                  onBlur={handleEmailBlur}
                  disabled={isSubmitting || isLocked}
                  invalid={Boolean(emailError)}
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? 'email-error' : 'email-help'}
                  className="w-full min-h-[44px] text-base"
                />
                <label htmlFor="email">Correo institucional (@unsch.edu.pe)</label>
              </FloatLabel>
              {emailError ? (
                <small
                  id="email-error"
                  role="alert"
                  className="block mt-1.5 text-xs text-utility-error font-medium"
                >
                  {emailError}
                </small>
              ) : (
                <small id="email-help" className="block mt-1 text-xs text-muted-foreground">
                  Ejemplo: admin.otic@unsch.edu.pe (se normaliza a minúsculas).
                </small>
              )}
            </div>

            {/* CMP-003: PasswordField (Password con toggleMask y feedback={false}) */}
            <div className="pt-1">
              <FloatLabel>
                <Password
                  inputId="password"
                  value={password}
                  onChange={handlePasswordChange}
                  onBlur={handlePasswordBlur}
                  toggleMask
                  feedback={false}
                  autoComplete="current-password"
                  disabled={isSubmitting || isLocked}
                  invalid={Boolean(passwordError)}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? 'password-error' : undefined}
                  className="w-full"
                  inputClassName="w-full min-h-[44px] text-base"
                  pt={{
                    root: { className: 'w-full' }
                  }}
                />
                <label htmlFor="password">Contraseña</label>
              </FloatLabel>
              {passwordError && (
                <small
                  id="password-error"
                  role="alert"
                  className="block mt-1.5 text-xs text-utility-error font-medium"
                >
                  {passwordError}
                </small>
              )}
            </div>

            {/* CMP-004: RememberSessionToggle (Checkbox accesible con hit-area >= 44px) */}
            <div className="flex items-center justify-between gap-2 min-h-[44px]">
              <div className="flex items-center gap-2.5">
                <Checkbox
                  inputId="remember_me"
                  checked={rememberMe}
                  disabled={isSubmitting || isLocked}
                  onChange={(e: CheckboxChangeEvent) => setRememberMe(Boolean(e.checked))}
                />
                <label
                  htmlFor="remember_me"
                  className="text-xs font-medium text-foreground cursor-pointer select-none"
                >
                  Mantener sesión activa en este equipo
                </label>
              </div>
              <span className="text-xs text-muted-foreground">Cookie HttpOnly</span>
            </div>

            {/* CMP-005: SubmitAction (Único Button primario en toda la pantalla) */}
            <Button
              type="submit"
              label={
                isLocked
                  ? `Bloqueado (${lockCountdown}s)`
                  : isSubmitting
                    ? 'Verificando credenciales...'
                    : 'Ingresar al Sistema'
              }
              icon={primeIcon('pi pi-sign-in')}
              loading={isSubmitting}
              disabled={isSubmitting || isLocked}
              aria-busy={isSubmitting}
              className="w-full min-h-[48px] text-sm font-semibold"
            />
          </form>
        )}

        {/* Barra de verificación de estados UI (Frontend-First) — todos botones secundarios/texto */}
        <section
          aria-label="Verificación de estados de autenticación (Frontend-First)"
          className="pt-4 border-t border-border space-y-2"
        >
          <p className="text-xs font-semibold text-muted-foreground m-0">
            Simulación Frontend-First (RF-001 · RN-SEG-03):
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="small"
              text
              severity="secondary"
              label="Credencial Demo"
              className="min-h-[36px] px-2 py-1 text-xs"
              onClick={() => {
                setIsSkeletonPreview(false);
                setLockCountdown(0);
                setEmail('admin.otic@unsch.edu.pe');
                setPassword('Unsch2026');
                setEmailError(null);
                setPasswordError(null);
                setInlineFeedback(null);
              }}
            />
            <Button
              type="button"
              size="small"
              text
              severity="secondary"
              label="Skeleton"
              className="min-h-[36px] px-2 py-1 text-xs"
              onClick={() => setIsSkeletonPreview((v) => !v)}
            />
            <Button
              type="button"
              size="small"
              text
              severity="secondary"
              label="401 Inválido"
              className="min-h-[36px] px-2 py-1 text-xs"
              onClick={() => {
                setIsSkeletonPreview(false);
                if (!email) setEmail('ana.quispe@unsch.edu.pe');
                if (!password) setPassword('ClaveErrada1');
                void ejecutarAutenticacion(401);
              }}
            />
            <Button
              type="button"
              size="small"
              text
              severity="secondary"
              label="403 Suspendida"
              className="min-h-[36px] px-2 py-1 text-xs"
              onClick={() => {
                setIsSkeletonPreview(false);
                setEmail('rosa.gutierrez@unsch.edu.pe');
                setPassword('Unsch2026');
                void ejecutarAutenticacion(403);
              }}
            />
            <Button
              type="button"
              size="small"
              text
              severity="secondary"
              label="429 Bloqueo"
              className="min-h-[36px] px-2 py-1 text-xs"
              onClick={() => {
                setIsSkeletonPreview(false);
                if (!email) setEmail('admin.otic@unsch.edu.pe');
                if (!password) setPassword('Unsch2026');
                void ejecutarAutenticacion(429);
              }}
            />
            <Button
              type="button"
              size="small"
              text
              severity="secondary"
              label="500 Error Red"
              className="min-h-[36px] px-2 py-1 text-xs"
              onClick={() => {
                setIsSkeletonPreview(false);
                if (!email) setEmail('admin.otic@unsch.edu.pe');
                if (!password) setPassword('Unsch2026');
                void ejecutarAutenticacion(500);
              }}
            />
          </div>
        </section>

        <footer className="pt-2 text-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-[44px] px-3 text-xs font-semibold text-brand-primary hover:underline"
          >
            <PrimeIcon name="pi-arrow-left" className="w-4 h-4 mr-1.5 text-xs" />
            Volver al Portal Público
          </Link>
        </footer>
      </Card>
    </main>
  );
}

export function LoginScreen() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center p-4 bg-brand-header">
          <div className="w-[92vw] max-w-[440px] rounded-2xl bg-soft p-8 space-y-4">
            <Skeleton width="3rem" height="3rem" shape="circle" className="mx-auto" />
            <Skeleton width="70%" height="1.75rem" className="mx-auto" />
            <Skeleton width="100%" height="2.75rem" />
            <Skeleton width="100%" height="2.75rem" />
            <Skeleton width="100%" height="3rem" />
          </div>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
