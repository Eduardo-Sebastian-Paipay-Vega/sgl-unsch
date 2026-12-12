'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card } from 'primereact/card';
import { InputText } from 'primereact/inputtext';
import { Password } from 'primereact/password';
import { Checkbox, type CheckboxChangeEvent } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import { Skeleton } from 'primereact/skeleton';
import { useInstitution } from '@/shared/providers/institution-provider';
import { InstitutionEmblem } from '@/shared/components/institution-emblem';
import {
  identityAdapter,
  IdentityAdapterError
} from '@/modules/identity/adapters/identity.adapter';
import { TurnstileWidget } from '@/shared/components/turnstile/TurnstileWidget';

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
  const simulationRef = useRef<HTMLDetailsElement>(null);
  // Cloudflare Turnstile (acción `login`): obligatorio en producción o cuando hay clave pública.
  // El token es de un solo uso; tras cada envío se remonta el widget (turnstileNonce) para pedir otro.
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const turnstileRequired = process.env.NODE_ENV === 'production' || Boolean(siteKey);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileNonce, setTurnstileNonce] = useState(0);
  const clearTurnstileToken = useCallback(() => setTurnstileToken(''), []);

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

  // Un campo vacío no muestra "obligatorio" al perder el foco (evita recibir al usuario con una
  // alerta por el autofocus); esa validación se dispara al enviar el formulario.
  const handleEmailBlur = () => {
    if (!email.trim() && !emailError) return;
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
    if (!password && !passwordError) return;
    setPasswordTouched(true);
    setPasswordError(validatePassword(password));
  };

  const ejecutarAutenticacion = async (simulateStatus?: 200 | 401 | 403 | 429 | 500) => {
    if (isSubmitting || lockCountdown > 0 || (turnstileRequired && !turnstileToken)) return;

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
          turnstileToken: turnstileToken || undefined,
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
      if (turnstileRequired) {
        setTurnstileToken('');
        setTurnstileNonce((n) => n + 1);
      }
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void ejecutarAutenticacion();
  };

  const isLocked = lockCountdown > 0;

  // Simulador Frontend-First: solo en desarrollo, o en staging si QA lo activa con
  // NEXT_PUBLIC_AUTH_SIMULATION=true. Nunca forma parte del flujo del operador en producción.
  const showSimulation =
    process.env.NODE_ENV !== 'production';

  return (
    // El cabezal, el fondo y el pie los pone el PublicShell del grupo (auth): aquí solo la tarjeta.
    <div className="flex w-full flex-col items-center">
      <Toast ref={toastRef} position="top-right" />

      {/* CMP-001: AuthCard (Tarjeta centrada max-w-[440px], 92vw en móvil, superficie marfil y borde dorado) */}
      <Card
        className="public-card w-[92vw] max-w-[440px] border border-public-hairline bg-card text-foreground"
        pt={{
          body: { className: 'p-6 sm:px-8 sm:py-7' },
          content: { className: 'p-0 space-y-5' }
        }}
      >
        {/* Encabezado institucional: un solo <h1> y el nombre completo debajo */}
        <header className="text-center space-y-1.5">
          <div className="h-16 w-14 mx-auto mb-2 flex items-center justify-center font-bold text-sm text-foreground" aria-hidden="true">
            <InstitutionEmblem />
          </div>
          <h1 className="font-heading text-2xl font-bold text-brand-primary m-0">Iniciar sesión</h1>
          <p className="text-sm text-muted-foreground m-0">{config.systemName}</p>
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
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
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

            {/* CMP-002: IdentifierInput (label visible + InputText; el placeholder es solo un ejemplo) */}
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-semibold text-foreground">
                Correo institucional
              </label>
              <InputText
                id="email"
                type="email"
                autoComplete="username"
                autoFocus
                placeholder="usuario@unsch.edu.pe"
                value={email}
                onChange={handleEmailChange}
                onBlur={handleEmailBlur}
                disabled={isSubmitting || isLocked}
                invalid={Boolean(emailError)}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? 'email-error' : undefined}
                className="w-full h-11 text-base rounded-public-control"
              />
              {emailError && (
                <small id="email-error" role="alert" className="block text-xs text-utility-error font-medium">
                  {emailError}
                </small>
              )}
            </div>

            {/* CMP-003: PasswordField (Password con toggleMask; el IconField interno ocupa todo el ancho) */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-sm font-semibold text-foreground">
                Contraseña
              </label>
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
                inputClassName="w-full h-11 text-base rounded-public-control"
                pt={{ root: { className: 'w-full' } }}
              />
              {passwordError && (
                <small id="password-error" role="alert" className="block text-xs text-utility-error font-medium">
                  {passwordError}
                </small>
              )}
            </div>

            {/* CMP-004: RememberSessionToggle + ayuda de acceso */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 min-h-[44px]">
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
                  Mantener sesión activa
                </label>
              </div>
              <a
                href={`mailto:${config.contactEmail}?subject=${encodeURIComponent('Problemas para ingresar al SGL')}`}
                className="inline-flex items-center min-h-[44px] text-xs font-semibold text-brand-primary hover:underline"
              >
                ¿Problemas para ingresar?
              </a>
            </div>
            <div className="-mt-3">
              <Link
                href="/recuperar-contrasena"
                className="inline-flex items-center min-h-[44px] text-xs font-semibold text-brand-primary hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>

            {/* Verificación anti-bots de Cloudflare Turnstile; el servidor valida el token con Siteverify */}
            {siteKey && (
              <div role="group" aria-label="Verificación de seguridad" className="space-y-1">
                <TurnstileWidget
                  key={turnstileNonce}
                  siteKey={siteKey}
                  action="login"
                  onToken={setTurnstileToken}
                  onExpire={clearTurnstileToken}
                />
                {!turnstileToken && (
                  <p className="m-0 text-xs text-muted-foreground">
                    Completa la verificación de seguridad para habilitar el ingreso.
                  </p>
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
              disabled={isSubmitting || isLocked || (turnstileRequired && !turnstileToken)}
              aria-busy={isSubmitting}
              className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold rounded-public-control"
              pt={{ label: { className: 'flex-none' }, icon: { className: 'm-0' }, loadingIcon: { className: 'm-0' } }}
            />
          </form>
        )}

      </Card>

      {/* Simulación Frontend-First (RF-001 · RN-SEG-03): fuera de la tarjeta, plegada en un
          panel flotante sobre el pie; oculta en producción salvo NEXT_PUBLIC_AUTH_SIMULATION. */}
      {showSimulation && (
      <details ref={simulationRef} className="group fixed bottom-28 right-4 z-30 sm:bottom-16 max-w-[calc(100vw-2rem)] sm:max-w-sm">
        <summary className="ml-auto flex w-fit cursor-pointer list-none items-center gap-2 rounded-pill border border-border bg-card px-3.5 min-h-[40px] text-xs font-semibold text-foreground shadow-public [&::-webkit-details-marker]:hidden">
          <PrimeIcon name="pi-sliders-h" className="w-3.5 h-3.5" />
          Simulación de estados
        </summary>
        <section
          aria-label="Verificación de estados de autenticación (Frontend-First)"
          className="public-card mb-2 mt-2 space-y-3 border border-border bg-card p-4 text-foreground"
        >
          <p className="m-0 text-xs text-muted-foreground">
            Solo demostración de estados de autenticación (RF-001 · RN-SEG-03).
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className="min-h-[36px] rounded-md border border-border bg-muted/50 px-2.5 text-xs font-medium text-foreground hover:bg-muted"
              onClick={() => {
                simulationRef.current?.removeAttribute('open');
                (() => {
                setIsSkeletonPreview(false);
                setLockCountdown(0);
                setEmail('admin.otic@unsch.edu.pe');
                setPassword('Unsch2026');
                setEmailError(null);
                setPasswordError(null);
                setInlineFeedback(null);
              })();
              }}
            >
              Credencial Demo
            </button>
            <button
              type="button"
              className="min-h-[36px] rounded-md border border-border bg-muted/50 px-2.5 text-xs font-medium text-foreground hover:bg-muted"
              onClick={() => {
                simulationRef.current?.removeAttribute('open');
                (() => setIsSkeletonPreview((v) => !v))();
              }}
            >
              Skeleton
            </button>
            <button
              type="button"
              className="min-h-[36px] rounded-md border border-border bg-muted/50 px-2.5 text-xs font-medium text-foreground hover:bg-muted"
              onClick={() => {
                simulationRef.current?.removeAttribute('open');
                (() => {
                setIsSkeletonPreview(false);
                if (!email) setEmail('ana.quispe@unsch.edu.pe');
                if (!password) setPassword('ClaveErrada1');
                void ejecutarAutenticacion(401);
              })();
              }}
            >
              401 Inválido
            </button>
            <button
              type="button"
              className="min-h-[36px] rounded-md border border-border bg-muted/50 px-2.5 text-xs font-medium text-foreground hover:bg-muted"
              onClick={() => {
                simulationRef.current?.removeAttribute('open');
                (() => {
                setIsSkeletonPreview(false);
                setEmail('rosa.gutierrez@unsch.edu.pe');
                setPassword('Unsch2026');
                void ejecutarAutenticacion(403);
              })();
              }}
            >
              403 Suspendida
            </button>
            <button
              type="button"
              className="min-h-[36px] rounded-md border border-border bg-muted/50 px-2.5 text-xs font-medium text-foreground hover:bg-muted"
              onClick={() => {
                simulationRef.current?.removeAttribute('open');
                (() => {
                setIsSkeletonPreview(false);
                if (!email) setEmail('admin.otic@unsch.edu.pe');
                if (!password) setPassword('Unsch2026');
                void ejecutarAutenticacion(429);
              })();
              }}
            >
              429 Bloqueo
            </button>
            <button
              type="button"
              className="min-h-[36px] rounded-md border border-border bg-muted/50 px-2.5 text-xs font-medium text-foreground hover:bg-muted"
              onClick={() => {
                simulationRef.current?.removeAttribute('open');
                (() => {
                setIsSkeletonPreview(false);
                if (!email) setEmail('admin.otic@unsch.edu.pe');
                if (!password) setPassword('Unsch2026');
                void ejecutarAutenticacion(500);
              })();
              }}
            >
              500 Error Red
            </button>
          </div>
        </section>
      </details>
      )}
    </div>
  );
}

export function LoginScreen() {
  return (
    <Suspense
      fallback={
        <div className="flex w-full justify-center">
          <div className="public-card w-[92vw] max-w-[440px] border border-public-hairline bg-card p-8 space-y-4">
            <Skeleton width="3rem" height="3rem" shape="circle" className="mx-auto" />
            <Skeleton width="70%" height="1.75rem" className="mx-auto" />
            <Skeleton width="100%" height="2.75rem" />
            <Skeleton width="100%" height="2.75rem" />
            <Skeleton width="100%" height="2.75rem" />
          </div>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
