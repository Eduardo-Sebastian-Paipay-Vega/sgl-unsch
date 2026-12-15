'use client';

import React from 'react';
import { ScreenErrorBoundary } from '@/shared/system-states/ScreenErrorBoundary';

export interface PageShellProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'viewport';
  withErrorBoundary?: boolean;
  children: React.ReactNode;
}

/**
 * Contenedor raíz transversal de vistas internas bajo `(dashboard)` (RFC-UI-001).
 * - No aplica `max-w-*`, `px-*`, `pt-*` ni `pb-*` (delegados exclusivamente al `<main>` del layout).
 * - Usa `flex flex-col gap-6` (24px) en lugar de `space-y-*` para que portales (`Toast`, `Tooltip`,
 *   `ConfirmDialog`) y regiones `sr-only` nunca inyecten márgenes fantasma antes de `PageHeader`.
 * - `variant="viewport"` acota la altura en desktop (`≥768px`) hasta 1 rem sobre el pie (absorbe el `pb-*` del `<main>`) para tablas `DataTable` con
 *   `scrollable scrollHeight="flex"`, sin provocar doble scroll en portátiles de 768px.
 */
export function PageShell({
  variant = 'default',
  withErrorBoundary = true,
  className = '',
  children,
  ...rest
}: PageShellProps) {
  const baseClass =
    variant === 'viewport'
      ? 'w-full min-w-0 flex flex-col gap-6 md:-mb-4 md:h-[calc(100dvh-6.5rem)] md:min-h-[28rem] lg:-mb-6 lg:h-[calc(100dvh-6.5rem)]'
      : 'w-full min-w-0 flex flex-col gap-6';

  return (
    <div className={`${baseClass} ${className}`.trim()} {...rest}>
      {withErrorBoundary ? <ScreenErrorBoundary>{children}</ScreenErrorBoundary> : children}
    </div>
  );
}

export interface PageFormContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

/**
 * Contenedor de ancho de lectura óptimo para bloques de formulario largos,
 * ubicado SIEMPRE debajo de `<PageHeader>` (nunca envolviendo al `PageHeader`).
 */
export function PageFormContainer({
  className = '',
  children,
  ...rest
}: PageFormContainerProps) {
  return (
    <div className={`w-full max-w-4xl flex flex-col gap-6 ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
