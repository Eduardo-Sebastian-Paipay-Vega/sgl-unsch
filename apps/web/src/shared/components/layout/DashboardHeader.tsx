'use client';

import React from 'react';
import { Menu } from 'lucide-react';
import type { CanonicalRoleCode } from '@/modules/identity/adapters/identity.adapter';
import { InstitutionEmblem } from '@/shared/components/institution-emblem';
import { ThemeToggle } from '@/shared/components/theme-toggle';
import { GlobalSearch } from '@/shared/components/layout/GlobalSearch';

export interface DashboardHeaderProps {
  institutionCode: string;
  currentRole: CanonicalRoleCode;
  onOpenMobileMenu: () => void;
}

/**
 * Cabezal del área autenticada: buscador global al centro (Ctrl/⌘ + K), tema a la derecha y, en móvil,
 * botón del menú y nombre del sistema. Un único buscador: en móvil baja a su propia fila.
 */
export function DashboardHeader({ institutionCode, currentRole, onOpenMobileMenu }: DashboardHeaderProps) {
  return (
    <header data-app-header className="sticky top-0 z-20 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-card px-4 py-2 sm:px-6 md:h-14 md:flex-nowrap md:py-0 lg:px-8">
      <button
        type="button"
        onClick={onOpenMobileMenu}
        className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
        aria-label="Abrir menú de navegación"
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="flex items-center gap-2 md:hidden">
        <span aria-hidden="true" className="flex h-8 w-7 shrink-0 items-center justify-center text-[9px] font-bold text-foreground">
          <InstitutionEmblem />
        </span>
        <span className="text-sm font-semibold text-foreground">SGL {institutionCode}</span>
      </div>

      <div data-search-slot className="order-last flex w-full justify-center pb-1 md:order-none md:min-w-0 md:flex-1 md:pb-0">
        <GlobalSearch currentRole={currentRole} />
      </div>

      <div className="ml-auto flex items-center md:ml-0">
        <ThemeToggle variant="icon" />
      </div>
    </header>
  );
}
