'use client';

import React from 'react';
import { SystemStateLayout } from './SystemStateLayout';
import type { SystemStateAction } from './types';

export interface SuccessStateProps {
  title?: string;
  description?: string;
  summary?: Array<{ label: string; value: string }>;
  receiptCode?: string;
  primaryAction?: SystemStateAction;
  secondaryAction?: SystemStateAction;
}

export function SuccessState({
  title = 'Operación completada correctamente',
  description = 'Los cambios fueron registrados y confirmados por el sistema.',
  summary,
  receiptCode,
  primaryAction = { label: 'Continuar', href: '/' },
  secondaryAction
}: SuccessStateProps) {
  return (
    <SystemStateLayout
      role="status"
      ariaLive="polite"
      illustration="success"
      badgeText="Confirmado"
      badgeSeverity="success"
      title={title}
      description={description}
      primaryAction={primaryAction}
      secondaryAction={secondaryAction}
    >
      {(receiptCode || (summary && summary.length > 0)) && (
        <div className="bg-muted border border-border rounded-xl p-4 text-left space-y-2 text-xs">
          {receiptCode && (
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
              <span className="text-muted-foreground font-medium">
                Código de comprobante
              </span>
              <span className="font-mono font-bold text-foreground">
                {receiptCode}
              </span>
            </div>
          )}
          {summary?.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-2"
            >
              <span className="text-muted-foreground">{item.label}</span>
              <span className="font-semibold text-foreground text-right">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </SystemStateLayout>
  );
}
