'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import './css-layers.css';
import './globals.css';
import { getInstitutionConfig } from '@/shared/config/institution';

// Reemplaza al layout raíz: sin providers, así que el cabezal y el pie del PublicShell se
// replican aquí de forma estática (sin selector de tema ni useInstitution).
const institution = getInstitutionConfig();

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[GlobalErrorBoundary]', error);
    }
  }, [error]);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  const handleCopyDigest = async () => {
    if (!error.digest) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(error.digest);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <html lang="es">
      <body className="public-surface min-h-dvh antialiased flex flex-col">
        <header className="flex items-center px-4 pt-4 sm:px-[3%] sm:pt-[30px]">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- recarga completa a propósito: el árbol de React falló */}
          <a href="/" className="public-pill px-3.5" aria-label="UNSCH Labs, volver al inicio">
            {/* eslint-disable-next-line @next/next/no-img-element -- sin next/image fuera del layout raíz */}
            <img src="/brand/unsch-labs.png" alt="UNSCH Labs" width={120} height={40} />
          </a>
        </header>
        <main id="contenido" className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
        <section
          role="alert"
          className="public-card w-full max-w-lg bg-card border border-public-hairline text-foreground p-6 sm:p-8 text-center flex flex-col items-center"
        >
          <div className="state-icon-halo mb-4 grid size-28 shrink-0 place-items-center rounded-full" aria-hidden="true">
          <div
            data-motion-theme="brand"
            className="mdes mdes--error-once"
          >
            <svg viewBox="0 0 160 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <g data-part="hero">
                <rect
                  x="30"
                  y="24"
                  width="100"
                  height="72"
                  rx="10"
                  fill="var(--motion-surface)"
                  stroke="var(--motion-stroke)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="80"
                  cy="54"
                  r="16"
                  fill="var(--motion-danger)"
                  fillOpacity="0.14"
                  stroke="var(--motion-danger)"
                  strokeWidth="2.5"
                />
                <path
                  d="M80 46 V56"
                  stroke="var(--motion-danger)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="80" cy="62" r="2" fill="var(--motion-danger)" />
                <line
                  x1="54"
                  y1="82"
                  x2="106"
                  y2="82"
                  stroke="var(--motion-primary)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </div>
          </div>

          <p className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-destructive/10 text-destructive border border-destructive/20 mb-3">
            Error 500 · Error crítico del sistema
          </p>
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="font-heading text-xl sm:text-2xl font-bold text-foreground tracking-tight text-balance outline-none"
          >
            Ocurrió un problema inesperado
          </h1>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto text-pretty">
            El aplicativo encontró un fallo inesperado al renderizar la vista.
            Puedes intentar recargar de forma segura.
          </p>

          {error.digest && (
            <details className="w-full mt-5 text-left bg-muted border border-border rounded-xl px-4 py-3 text-xs text-muted-foreground">
              <summary className="cursor-pointer font-semibold text-foreground select-none min-h-[44px] flex items-center">
                Detalle técnico para soporte
              </summary>
              <div className="mt-2 flex items-center justify-between gap-3">
                <div className="font-mono text-[11px] break-all text-foreground">
                  Código de referencia: <strong>{error.digest}</strong>
                </div>
                <button
                  type="button"
                  aria-label="Copiar código de referencia"
                  onClick={() => {
                    void handleCopyDigest();
                  }}
                  className="shrink-0 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted transition"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-utility-success" aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <span role="status" aria-live="polite" className="sr-only">
                {copied ? 'Código copiado' : ''}
              </span>
            </details>
          )}

          <div className="mt-6 w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="h-11 px-4 text-sm font-semibold text-primary-foreground bg-brand-primary hover:bg-brand-primary-dark rounded-public-control transition"
            >
              Reintentar
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.href = '/';
              }}
              className="h-11 px-4 text-sm font-semibold text-foreground bg-card border border-border hover:bg-muted rounded-public-control transition"
            >
              Volver al inicio
            </button>
          </div>
        </section>
        </main>
        <footer className="public-footer px-4 pb-3 pt-2 sm:px-[3%]">
          <div className="flex flex-col items-center justify-between gap-x-6 text-center text-xs sm:flex-row sm:text-left">
            <p className="m-0 py-2">
              © {new Date().getFullYear()} UNSCH — Sistema de Gestión de Laboratorios (SGL)
            </p>
            <nav aria-label="Enlaces del pie" className="flex items-center gap-1">
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- recarga completa a propósito */}
              <a href="/" className="public-footer-link">Inicio</a>
              <span aria-hidden="true">·</span>
              <a href={`mailto:${institution.contactEmail}`} className="public-footer-link">Soporte</a>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
