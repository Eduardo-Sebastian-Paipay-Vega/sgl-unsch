'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ProgressBar } from 'primereact/progressbar';
import { StateIllustration } from './motion/StateIllustration';
import {
  subscribeBlockingLoader,
  type BlockingLoaderState
} from './system-state-bus';

export interface FullPageLoaderProps {
  visible: boolean;
  message?: string;
  /**
   * Progreso real (0-100). Si es null/undefined, se muestra modo indeterminado
   * para mantener honestidad de progreso.
   */
  progress?: number | null;
}

export function FullPageLoader({
  visible,
  message = 'Procesando operación… No cierres esta ventana.',
  progress = null
}: FullPageLoaderProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    overlayRef.current?.focus();

    const trapFocus = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        overlayRef.current?.focus();
      }
    };

    document.addEventListener('keydown', trapFocus);
    return () => {
      document.removeEventListener('keydown', trapFocus);
      previouslyFocused?.focus();
    };
  }, [visible]);

  if (!visible) return null;

  const hasRealProgress =
    typeof progress === 'number' && Number.isFinite(progress);
  const clamped = hasRealProgress
    ? Math.max(0, Math.min(100, Math.round(progress)))
    : undefined;

  return (
    <div
      ref={overlayRef}
      tabIndex={-1}
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs px-4 outline-none"
    >
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 text-center flex flex-col items-center">
        <StateIllustration kind="loader" />
        <p className="mt-3 text-sm font-semibold text-slate-900">{message}</p>

        <div className="w-full mt-4">
          {hasRealProgress ? (
            <ProgressBar
              value={clamped}
              mode="determinate"
              showValue
              style={{ height: '0.75rem' }}
            />
          ) : (
            <ProgressBar
              mode="indeterminate"
              showValue={false}
              style={{ height: '0.5rem' }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function GlobalBlockingLoaderHost() {
  const [state, setState] = useState<BlockingLoaderState>({ active: false });

  useEffect(() => {
    return subscribeBlockingLoader(setState);
  }, []);

  return (
    <FullPageLoader
      visible={state.active}
      message={state.message}
      progress={state.progress}
    />
  );
}
