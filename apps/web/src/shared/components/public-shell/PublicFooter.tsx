'use client';

import React from 'react';
import Link from 'next/link';
import { useInstitution } from '@/shared/providers/institution-provider';

/**
 * Pie institucional compacto de la superficie pública. Sin fondo ni borde propios: se apoya en
 * el patrón continuo de `.public-surface` para no crear otro marco.
 */
export function PublicFooter() {
  const { config } = useInstitution();
  const year = new Date().getFullYear();

  return (
    <footer className="public-footer px-4 pb-3 pt-2 sm:px-[3%]">
      <div className="flex flex-col items-center justify-between gap-x-6 text-center text-xs sm:flex-row sm:text-left">
        <p className="m-0 py-2" suppressHydrationWarning>
          © {year} UNSCH — Sistema de Gestión de Laboratorios (SGL)
        </p>
        <nav aria-label="Enlaces del pie" className="flex items-center gap-1">
          <Link href="/" className="public-footer-link">
            Inicio
          </Link>
          <span aria-hidden="true">·</span>
          <a
            href={`mailto:${config.contactEmail}`}
            className="public-footer-link"
          >
            Soporte
          </a>
        </nav>
      </div>
    </footer>
  );
}
