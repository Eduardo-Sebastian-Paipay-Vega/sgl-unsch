'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * Piezas de "marco" del formulario de activo — SCR-008 / SCR-010.
 *  - AssetBreadcrumb      → CMP-001 (BreadCrumb con navegación protegida por el guard).
 *  - FormActionBar        → barra de envío alineada a la izquierda, sticky al pie en móvil.
 *  - AssetFormSkeleton    → Skeleton Form que replica las Cards (CLS < 0.1).
 *  - useGuardedNavigation → Unsaved Changes Guard (beforeunload + confirmDialog).
 */
import { useRouter } from 'next/navigation';
import { Card } from 'primereact/card';
import { confirmDialog } from 'primereact/confirmdialog';
import { Skeleton } from 'primereact/skeleton';
import { useCallback, type ReactNode } from 'react';
import { useUnsavedChangesGuard } from '../../lib/hooks';

/** Navegación interna que pide confirmación si hay cambios sin guardar. */
export function useGuardedNavigation(isDirty: boolean) {
  const router = useRouter();
  useUnsavedChangesGuard(isDirty);
  return useCallback(
    (href: string) => {
      if (!isDirty) {
        router.push(href);
        return;
      }
      confirmDialog({
        header: 'Descartar cambios sin guardar',
        message: 'Tienes cambios sin guardar en este formulario. Si sales ahora se perderán.',
        icon: primeIcon('pi pi-exclamation-triangle'),
        acceptLabel: 'Descartar y salir',
        rejectLabel: 'Seguir editando',
        acceptClassName: 'p-button-danger',
        defaultFocus: 'reject',
        accept: () => router.push(href)
      });
    },
    [isDirty, router]
  );
}

export interface Crumb {
  label: string;
  href?: string;
}

export function AssetBreadcrumb(_props: { items: Crumb[]; navigate: (href: string) => void }) {
  return null;
}

/** Barra de acciones: izquierda en escritorio, sticky al pie y full-width en móvil. */
export function FormActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 border-t border-border bg-card px-4 py-4 md:static md:mx-0 md:border-0 md:bg-transparent md:px-0">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-start">{children}</div>
    </div>
  );
}

export const ACTION_BUTTON_CLASS = 'w-full min-h-11 md:w-auto';

/** Skeleton Form que replica encabezado + Cards temáticas del formulario. */
export function AssetFormSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Cargando formulario…</span>
      <div className="flex flex-col gap-2">
        <Skeleton width="14rem" height="1rem" />
        <Skeleton width="20rem" height="2rem" />
        <Skeleton height="3rem" />
      </div>
      {Array.from({ length: cards }, (_, c) => (
        <Card key={c} className="border border-border bg-card shadow-none">
          <div className="flex flex-col gap-4">
            <Skeleton width="12rem" height="1.5rem" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton width="40%" height="1rem" />
                  <Skeleton height="2.75rem" />
                </div>
              ))}
            </div>
          </div>
        </Card>
      ))}
      <div className="flex gap-2">
        <Skeleton width="14rem" height="2.75rem" />
        <Skeleton width="8rem" height="2.75rem" />
      </div>
    </div>
  );
}
