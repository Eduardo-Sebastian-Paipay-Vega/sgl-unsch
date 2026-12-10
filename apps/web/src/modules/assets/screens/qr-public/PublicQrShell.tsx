'use client';

/**
 * SCR-002 · `/qr/[codigo]` · RF-047 — `LandingShell` público mobile-first.
 * Cabecera institucional simple (sin sidebar ni header interno) + contenedor centrado
 * `max-w-[640px]` (100 % entre 360 y 480 px, sin scroll horizontal) + pie institucional.
 */
import React from 'react';
import { useInstitution } from '@/shared/providers/institution-provider';
import { InstitutionEmblem } from '@/shared/components/institution-emblem';
import { ThemeToggle } from '@/shared/components/theme-toggle';

export function PublicQrShell({ children }: { children: React.ReactNode }) {
  const { config } = useInstitution();

  return (
    <div className="public-surface flex min-h-screen flex-col overflow-x-hidden">
      <header className="bg-public-wine text-white">
        <div className="mx-auto flex w-full max-w-[640px] items-center gap-4 px-4 py-4">
          <span
            aria-hidden="true"
            className="inline-flex h-12 w-10 shrink-0 items-center justify-center font-heading text-sm font-bold tracking-wide"
          >
            <InstitutionEmblem tone="light" />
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

      <footer className="bg-public-night text-white">
        <div className="mx-auto w-full max-w-[640px] px-4 py-5 text-sm text-public-night-muted">
          <p>{config.footerText}</p>
          <p className="mt-2">
            Soporte:{' '}
            <a className="font-medium text-public-gold-soft underline hover:text-white" href={`mailto:${config.contactEmail}`}>
              {config.contactEmail}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
