'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Check, Copy } from 'lucide-react';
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
  const router = useRouter();

  const handleClick = () => {
    if (action.disabled) return;
    action.onClick?.();
    if (action.href) {
      router.push(action.href);
    }
  };

  return (
    <Button
      type="button"
      label={action.label}
      onClick={handleClick}
      disabled={action.disabled}
      loading={action.loading}
      severity={action.severity ?? (isPrimary ? undefined : 'secondary')}
      outlined={action.outlined ?? !isPrimary}
      className={
        isPrimary && !action.severity
          ? 'h-11 bg-brand-primary border-brand-primary hover:bg-brand-primary-dark text-primary-foreground text-sm font-semibold px-4 rounded-public-control'
          : 'h-11 text-sm font-semibold px-4 rounded-public-control'
      }
    />
  );
}

function TraceIdSupportPanel({ traceId }: { traceId: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(traceId);
      }
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2500);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  return (
    <details className="w-full mt-5 text-left bg-muted border border-border rounded-xl px-4 py-3 text-xs text-muted-foreground">
      <summary className="cursor-pointer font-semibold text-foreground select-none min-h-[44px] flex items-center">
        Detalle técnico para soporte
      </summary>
      <div className="mt-2 flex items-center justify-between gap-3">
        <div className="font-mono text-[11px] break-all text-foreground">
          Código de referencia: <strong>{traceId}</strong>
        </div>
        <Button
          type="button"
          size="small"
          outlined
          severity="secondary"
          aria-label="Copiar código de referencia"
          onClick={() => {
            void handleCopy();
          }}
          icon={
            copied ? (
              <Check className="w-4 h-4 text-utility-success" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4" aria-hidden="true" />
            )
          }
          className="shrink-0 min-h-[44px] min-w-[44px]"
        />
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? 'Código copiado' : ''}
      </span>
    </details>
  );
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
  const titleRef = useRef<HTMLHeadingElement>(null);

  // El foco programático va al título (anuncia la página a lectores de pantalla) y no a un
  // contenedor de ancho completo, que pintaba un marco dorado con :focus-visible.
  useEffect(() => {
    if (autoFocus && titleRef.current) {
      titleRef.current.focus({ preventScroll: true });
    }
  }, [autoFocus]);

  return (
    <section
      role={role}
      aria-live={ariaLive}
      className={`w-full flex items-center justify-center ${compact ? 'py-8' : 'py-2'}`}
    >
      <div className="public-card w-full max-w-lg bg-card border border-public-hairline text-foreground p-6 sm:p-8 text-center flex flex-col items-center">
        <div
          className="state-icon-halo mb-4 grid size-28 shrink-0 place-items-center rounded-full"
          aria-hidden="true"
        >
          <StateIllustration kind={illustration} />
        </div>

        {badgeText && (
          <div className="mb-3">
            <Tag value={badgeText} severity={badgeSeverity} rounded />
          </div>
        )}

        <h1
          ref={titleRef}
          tabIndex={autoFocus ? -1 : undefined}
          className="font-heading text-xl sm:text-2xl font-bold text-foreground tracking-tight text-balance outline-none"
        >
          {title}
        </h1>

        <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto text-pretty">
          {description}
        </p>

        {children && <div className="w-full mt-5">{children}</div>}

        {traceId && <TraceIdSupportPanel traceId={traceId} />}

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
