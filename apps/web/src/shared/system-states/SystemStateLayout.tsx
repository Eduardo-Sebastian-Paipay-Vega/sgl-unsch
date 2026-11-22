'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { StateIllustration } from './motion/StateIllustration';
import type { IllustrationKind, SystemStateAction } from './types';

export interface SystemStateLayoutProps {
  illustration: IllustrationKind;
  badgeText?: string;
  badgeSeverity?: 'success' | 'info' | 'warning' | 'danger' | 'secondary' | 'contrast';
  title: string;
  description: string;
  role?: 'alert' | 'status' | 'alertdialog';
  ariaLive?: 'polite' | 'assertive' | 'off';
  autoFocus?: boolean;
  traceId?: string;
  primaryAction?: SystemStateAction;
  secondaryAction?: SystemStateAction;
  children?: React.ReactNode;
  compact?: boolean;
}

function ActionButton({
  action,
  isPrimary
}: {
  action: SystemStateAction;
  isPrimary: boolean;
}) {
  const buttonEl = (
    <Button
      type="button"
      label={action.label}
      onClick={action.onClick}
      disabled={action.disabled}
      loading={action.loading}
      severity={action.severity ?? (isPrimary ? undefined : 'secondary')}
      outlined={action.outlined ?? !isPrimary}
      className={
        isPrimary && !action.severity
          ? 'bg-brand-primary border-brand-primary hover:bg-brand-primary-dark text-white text-sm font-semibold px-4 py-2.5 rounded-lg'
          : 'text-sm font-semibold px-4 py-2.5 rounded-lg'
      }
    />
  );

  if (action.href && !action.disabled) {
    return (
      <Link href={action.href} className="inline-flex">
        {buttonEl}
      </Link>
    );
  }

  return buttonEl;
}

export function SystemStateLayout({
  illustration,
  badgeText,
  badgeSeverity = 'info',
  title,
  description,
  role = 'status',
  ariaLive,
  autoFocus = false,
  traceId,
  primaryAction,
  secondaryAction,
  children,
  compact = false
}: SystemStateLayoutProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoFocus && containerRef.current) {
      containerRef.current.focus();
    }
  }, [autoFocus]);

  return (
    <section
      ref={containerRef}
      tabIndex={autoFocus ? -1 : undefined}
      role={role}
      aria-live={ariaLive}
      className={`w-full flex items-center justify-center px-4 ${
        compact ? 'py-8' : 'min-h-[65vh] py-12'
      } outline-none`}
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 text-center flex flex-col items-center">
        <div className="mb-4">
          <StateIllustration kind={illustration} />
        </div>

        {badgeText && (
          <div className="mb-3">
            <Tag value={badgeText} severity={badgeSeverity} rounded />
          </div>
        )}

        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          {title}
        </h1>

        <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-md">
          {description}
        </p>

        {children && <div className="w-full mt-5">{children}</div>}

        {traceId && (
          <details className="w-full mt-5 text-left bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-600">
            <summary className="cursor-pointer font-semibold text-slate-700 select-none">
              Detalle técnico para soporte
            </summary>
            <div className="mt-2 font-mono text-[11px] break-all text-slate-700">
              Código de referencia: <strong>{traceId}</strong>
            </div>
          </details>
        )}

        {(primaryAction || secondaryAction) && (
          <div className="mt-6 w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            {primaryAction && <ActionButton action={primaryAction} isPrimary />}
            {secondaryAction && (
              <ActionButton action={secondaryAction} isPrimary={false} />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
