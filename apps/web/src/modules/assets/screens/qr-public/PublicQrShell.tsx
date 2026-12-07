'use client';

/**
 * SCR-002 · `/qr/[codigo]` · RF-047 — `LandingShell` público mobile-first.
 * Cabecera institucional simple (sin sidebar ni header interno) + contenedor centrado
 * `max-w-[640px]` (100 % entre 360 y 480 px, sin scroll horizontal) + pie institucional.
 */
import React from 'react';
import { useInstitution } from '@/shared/providers/institution-provider';
import { ThemeToggle } from '@/shared/components/theme-toggle';

export function PublicQrShell({ children }: { children: React.ReactNode }) {
  const { config } = useInstitution();

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-background text-foreground">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto flex w-full max-w-[640px] items-center gap-4 px-4 py-4">
          <span
            aria-hidden="true"
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-brand border border-primary-foreground/30 font-heading text-sm font-bold tracking-wide"
          >
            {config.acronym}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-heading text-base font-semibold leading-tight">{config.name}</p>
            <p className="truncate text-sm text-primary-foreground/80">{config.systemName}</p>
          </div>
          <ThemeToggle variant="icon" tone="on-brand" className="ml-auto shrink-0" />
        </div>
      </header>

      <main id="contenido" className="mx-auto w-full max-w-[640px] flex-1 px-4 py-6 md:py-8">
        {children}
      </main>

      <footer className="border-t border-border bg-muted">
        <div className="mx-auto w-full max-w-[640px] px-4 py-4 text-sm text-muted-foreground">
          <p>{config.footerText}</p>
          <p className="mt-2">
            Soporte:{' '}
            <a className="font-medium text-link underline hover:text-link-hover" href={`mailto:${config.contactEmail}`}>
              {config.contactEmail}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
