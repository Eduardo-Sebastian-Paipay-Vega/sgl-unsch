import React from 'react';
import { PublicHeader } from './PublicHeader';
import { PublicFooter } from './PublicFooter';

export interface PublicShellProps {
  children: React.ReactNode;
  /** Centra el contenido en el alto disponible (login y estados). `false` para páginas largas. */
  centered?: boolean;
}

/**
 * Shell estándar de la superficie pública (`/login`, páginas de estado, 404 y error raíz):
 * fondo andino continuo de borde a borde, cabezal institucional, `<main>` flexible y pie.
 * Es el único `<main>` del documento: las pantallas hijas no deben declarar otro.
 */
export function PublicShell({ children, centered = true }: PublicShellProps) {
  return (
    <div className="public-surface flex min-h-dvh flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-public-control focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-foreground"
      >
        Saltar al contenido
      </a>
      <PublicHeader />
      <main
        id="contenido"
        tabIndex={-1}
        className={`flex flex-1 flex-col px-4 py-6 outline-none sm:px-6 ${
          centered ? 'items-center justify-center' : ''
        }`}
      >
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
