'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-011 · `/activos/importar` · RF-041 · CMP-003 HashAndValidationProgress
 * (`ProgressBar` + `Message` + `Tag`)
 *  - `HashPanel`: % REAL de lectura del archivo para el SHA-256 (`sha256File`) y, al
 *    terminar, la huella completa de 64 hex (`font-mono break-all`) + copiar + Tag
 *    "Integridad verificada".
 *  - `OperationProgress`: ProgressBar real de subida/prevalidación o de ejecución.
 *  - `LoteVigencia`: cuenta regresiva 15:00 del lote PREVALIDADO (RN-ACT-58); aviso
 *    bajo 2 min y bloqueo al llegar a 00:00 con opción de volver al Paso 1.
 */
import React from 'react';
import { ProgressBar } from 'primereact/progressbar';
import { Message } from 'primereact/message';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { formatMmSs } from './import.utils';

export function OperationProgress({ id, label, value }: { id: string; label: string; value: number }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span id={`${id}-label`} className="font-medium text-foreground">
          {label}
        </span>
        <span className="tabular-nums text-muted-foreground">{value}%</span>
      </div>
      <ProgressBar
        value={value}
        showValue={false}
        aria-labelledby={`${id}-label`}
        aria-valuetext={`${value}%`}
        className="h-2"
      />
    </div>
  );
}

export interface HashPanelProps {
  hashing: boolean;
  progress: number;
  hash: string | null;
  onCopy: () => void;
}

export function HashPanel({ hashing, progress, hash, onCopy }: HashPanelProps) {
  if (hashing) {
    return <OperationProgress id="hash-progress" label="Calculando huella SHA-256 del archivo…" value={progress} />;
  }
  if (!hash) return null;
  return (
    <div className="flex flex-col gap-2 rounded-brand border border-border bg-muted p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-foreground">Huella SHA-256 del lote</span>
        <Tag severity="success" icon={primeIcon('pi pi-shield')} value="Integridad verificada" />
      </div>
      <div className="flex items-start gap-2">
        <code className="min-w-0 flex-1 break-all font-mono text-sm text-foreground" aria-label="Hash SHA-256">
          {hash}
        </code>
        <Button
          type="button"
          icon={primeIcon('pi pi-copy')}
          rounded
          text
          severity="secondary"
          aria-label="Copiar la huella SHA-256"
          onClick={onCopy}
          className="h-11 w-11 shrink-0"
        />
      </div>
    </div>
  );
}

export interface LoteVigenciaProps {
  secondsLeft: number;
  expired: boolean;
  onRestart: () => void;
}

export function LoteVigencia({ secondsLeft, expired, onRestart }: LoteVigenciaProps) {
  if (expired) {
    return (
      <div role="alert" aria-live="assertive">
        <Message
          severity="error"
          className="w-full justify-start"
          content={
            <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2">
                <PrimeIcon name="pi-hourglass" className="w-4 h-4 mt-1" />
                <p>
                  <strong>El lote expiró (Error 410).</strong> La vigencia de 15 minutos terminó y ya no puede confirmarse. Vuelve
                  al Paso 1 y prevalida el archivo otra vez.
                </p>
              </div>
              <Button
                type="button"
                label="Volver al Paso 1"
                icon={primeIcon('pi pi-arrow-left')}
                severity="danger"
                outlined
                onClick={onRestart}
                className="min-h-11 shrink-0"
              />
            </div>
          }
        />
      </div>
    );
  }
  const urgente = secondsLeft < 120;
  return (
    <Message
      severity={urgente ? 'warn' : 'info'}
      className="w-full justify-start"
      content={
        <div className="flex w-full flex-wrap items-center gap-2">
          <PrimeIcon name="pi-clock" className="w-4 h-4" />
          <span>Vigencia del lote prevalidado:</span>
          <strong className="font-mono tabular-nums" aria-hidden="true">
            {formatMmSs(secondsLeft)}
          </strong>
          <span className="sr-only">{Math.ceil(secondsLeft / 60)} minutos restantes</span>
          {urgente && <Tag severity="warning" icon={primeIcon('pi pi-exclamation-triangle')} value="Expira pronto" />}
        </div>
      }
    />
  );
}
