'use client';

/**
 * Campo de formulario accesible (WCAG 2.2 AA) — SCR-008 / SCR-010.
 * Asocia label (`htmlFor`), ayuda y error (`aria-describedby`) y expone `aria-invalid`.
 */
import type { ReactNode } from 'react';
import { Card } from 'primereact/card';
import { Divider } from 'primereact/divider';

export interface FieldA11y {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
  'aria-required'?: boolean;
}

export interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  help?: ReactNode;
  labelExtra?: ReactNode;
  className?: string;
  children: (a11y: FieldA11y) => ReactNode;
}

export function FormField({ id, label, required, error, help, labelExtra, className = '', children }: FormFieldProps) {
  const helpId = help ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, helpId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
          {required ? (
            <span className="ml-1 text-destructive" aria-hidden="true">
              *
            </span>
          ) : null}
          {required ? <span className="sr-only"> (obligatorio)</span> : null}
        </label>
        {labelExtra}
      </div>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy, 'aria-required': required || undefined })}
      {error ? (
        <small id={errorId} className="text-sm text-destructive">
          {error}
        </small>
      ) : null}
      {help ? (
        <small id={helpId} className="text-sm text-muted-foreground">
          {help}
        </small>
      ) : null}
    </div>
  );
}

export interface SectionCardProps {
  id: string;
  title: string;
  subtitle?: ReactNode;
  headerExtra?: ReactNode;
  children: ReactNode;
}

/** Card de sección temática con encabezado semántico (h2). */
export function SectionCard({ id, title, subtitle, headerExtra, children }: SectionCardProps) {
  return (
    <section aria-labelledby={`${id}-title`}>
      <Card className="border border-border bg-card shadow-none">
        <div className="flex flex-col gap-4">
          <header className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0">
              <h2 id={`${id}-title`} className="text-lg font-semibold text-foreground">
                {title}
              </h2>
              {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
            </div>
            {headerExtra ? <div className="flex flex-wrap gap-2">{headerExtra}</div> : null}
          </header>
          <Divider className="my-0" />
          {children}
        </div>
      </Card>
    </section>
  );
}

/** Clases comunes para inputs: ≥16px y ≥44px en móvil. */
export const INPUT_CLASS = 'w-full text-base min-h-11';
export const GRID_2 = 'grid grid-cols-1 gap-4 md:grid-cols-2';
