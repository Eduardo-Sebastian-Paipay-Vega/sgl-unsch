'use client';

import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import { useInstitution } from '@/shared/providers/institution-provider';
import { SessionProvider, useSession } from '@/shared/providers/session-provider';
import { AppSidebar } from '@/shared/components/sidebar';
import { InstitutionEmblem } from '@/shared/components/institution-emblem';
import { ThemeToggle } from '@/shared/components/theme-toggle';
import { SkeletonScreen } from '@/shared/system-states';
import { PrimeShell } from '@/shared/prime/PrimeShell';

/**
 * Layout del área autenticada. El rol activo sale de la sesión real (`GET /auth/me`, PD-R02):
 * ya no existe selector de rol ni rol por defecto en el cliente.
 */
export default function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <PrimeShell>
      <SessionProvider>
        <DashboardShell>{children}</DashboardShell>
      </SessionProvider>
    </PrimeShell>
  );
}

function DashboardShell({ children }: { children: React.ReactNode }) {
  const { config } = useInstitution();
  const { status, session, error, refresh, logout } = useSession();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  if (status !== 'authenticated' || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-4">
        {status === 'error' ? (
          <div role="alert" className="max-w-md text-center space-y-3">
            <p className="text-sm text-foreground">{error ?? 'No se pudo verificar la sesión.'}</p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors text-sm"
            >
              Reintentar
            </button>
          </div>
        ) : (
          <div className="w-full max-w-[1440px]" aria-busy="true">
            <SkeletonScreen />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Sidebar Izquierdo acoplado (260px expandido / 68px colapsado + Drawer móvil) */}
      <AppSidebar
        currentRole={session.rol}
        userName={session.usuario.nombreCompleto}
        onLogout={() => void logout()}
        isMobileOpen={isMobileNavOpen}
        onMobileClose={() => setIsMobileNavOpen(false)}
      />

      {/* Área Principal de Contenido */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Barra mínima solo en móvil (<768px) para abrir el drawer */}
        <div className="md:hidden h-14 px-4 flex items-center justify-between bg-card border-b border-border sticky top-0 z-20">
          <button
            type="button"
            onClick={() => setIsMobileNavOpen(true)}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            aria-label="Abrir menú de navegación"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="w-7 h-8 flex items-center justify-center text-[9px] font-bold text-foreground shrink-0"
            >
              <InstitutionEmblem />
            </span>
            <span className="text-sm font-semibold text-foreground">SGL {config.code}</span>
          </div>
          <ThemeToggle variant="icon" />
        </div>

        {/* Vista Principal */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-8 lg:pb-10 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Footer Minimalista */}
        <footer className="min-h-16 border-t border-border px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-center text-center text-xs text-muted-foreground bg-background shrink-0">
          <p>{config.footerText}</p>
        </footer>
      </div>
    </div>
  );
}
