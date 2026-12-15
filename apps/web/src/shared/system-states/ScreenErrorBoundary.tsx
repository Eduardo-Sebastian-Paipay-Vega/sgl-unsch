'use client';

import React from 'react';
import { Button } from 'primereact/button';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export interface ScreenErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
}

interface ScreenErrorBoundaryState {
  error: Error | null;
  traceId: string;
}

function createUiTraceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ui-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `ui-${Date.now().toString(36)}`;
}

/**
 * Error Boundary por pantalla (`E0-01`).
 * Cuando `error === null`, devuelve `children` sin nodo DOM envolvente para preservar
 * `flex flex-col gap-6` de `PageShell` (RFC-UI-001).
 */
export class ScreenErrorBoundary extends React.Component<
  ScreenErrorBoundaryProps,
  ScreenErrorBoundaryState
> {
  state: ScreenErrorBoundaryState = {
    error: null,
    traceId: ''
  };

  static getDerivedStateFromError(error: Error): ScreenErrorBoundaryState {
    return {
      error,
      traceId: createUiTraceId()
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[ScreenErrorBoundary]', error, info.componentStack);
    }
  }

  private handleReset = (): void => {
    this.setState({ error: null, traceId: '' });
    this.props.onReset?.();
  };

  render(): React.ReactNode {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <section
        role="alert"
        aria-live="assertive"
        className="rounded-xl border border-destructive/30 bg-card p-6 shadow-sm space-y-4"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 shrink-0 text-destructive mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-heading text-base font-bold text-foreground">
              No se pudo mostrar esta sección
            </h2>
            <p className="text-sm text-muted-foreground">
              Ocurrió un fallo inesperado al renderizar este componente. El resto de la aplicación sigue disponible.
            </p>
            <p className="font-mono text-xs text-muted-foreground tabular-nums">
              Referencia: {this.state.traceId}
            </p>
          </div>
        </div>

        <div>
          <Button
            type="button"
            label="Reintentar vista"
            size="small"
            outlined
            icon={<RotateCcw className="w-4 h-4 mr-1.5" aria-hidden="true" />}
            onClick={this.handleReset}
            className="min-h-[44px]"
          />
        </div>
      </section>
    );
  }
}
