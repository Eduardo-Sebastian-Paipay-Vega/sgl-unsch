'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ThemeToggle } from '@/shared/components/theme-toggle';

/**
 * Cabezal institucional de la superficie pública (§16 IDENTIDAD_VISUAL): píldora con la marca
 * *UNSCH Labs* enlazada al inicio y píldora con el selector de tema. Va en el flujo del documento
 * (no `fixed`) para que el `PublicShell` reparta el alto con `flex-col`.
 */
export function PublicHeader() {
  return (
    <header className="relative z-20 flex items-center justify-between px-4 pt-4 sm:px-[3%] sm:pt-[30px]">
      <Link href="/" className="public-pill px-3.5" aria-label="UNSCH Labs, volver al inicio">
        <Image src="/brand/unsch-labs.png" alt="UNSCH Labs" width={120} height={40} priority />
      </Link>
      <span className="public-pill">
        <ThemeToggle variant="icon" />
      </span>
    </header>
  );
}
