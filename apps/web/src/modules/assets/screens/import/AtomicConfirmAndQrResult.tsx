'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-011 · `/activos/importar` · RF-041 · CMP-005 AtomicConfirmAndQrResult
 * (`Button` + `Card` + `Message`)
 *  - Resumen del lote (archivo, hash SHA-256, laboratorio, total de filas).
 *  - Único Primary "Confirmar Importación Atómica" con `loading`; deshabilitado si hay
 *    errores o el lote expiró. La pantalla envía `Idempotency-Key` (reutilizada en
 *    reintentos: un lote ya CONFIRMADO devuelve el mismo resultado, RN-ACT-61).
 *  - ProgressBar real de ejecución (`onProgress`).
 *  - Éxito: `SuccessState` con activos creados + "Descargar etiquetas QR (PDF)" + "Ir al inventario".
 */
import React from 'react';
import { Card } from 'primereact/card';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { SuccessState } from '@/shared/system-states/SuccessState';
import type { ConfirmacionLoteDTO, PrevalidacionLoteDTO } from '../../adapters/assets.adapter';
import { formatDateTime } from '../../lib/files';
import { OperationProgress } from './HashAndValidationProgress';

export interface AtomicConfirmProps {
  lote: PrevalidacionLoteDTO;
  laboratorio: string;
  confirming: boolean;
  progress: number;
  disabled: boolean;
  disabledReason?: string;
  onConfirm: () => void;
}

export function AtomicConfirmPanel({ lote, laboratorio, confirming, progress, disabled, disabledReason, onConfirm }: AtomicConfirmProps) {
  const resumen: Array<{ label: string; value: React.ReactNode }> = [
    { label: 'Archivo', value: <span className="break-all">{lote.nombre_archivo}</span> },
    { label: 'Laboratorio destino', value: laboratorio },
    { label: 'Filas a importar', value: <span className="tabular-nums">{lote.total_filas}</span> },
    { label: 'Huella SHA-256', value: <code className="break-all font-mono text-xs">{lote.hash_lote}</code> }
  ];

  return (
    <Card className="rounded-brand border border-border shadow-card">
      <div className="flex flex-col gap-6">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Confirmar la importación</h2>
          <p className="text-sm text-muted-foreground">
            Se registrarán los {lote.total_filas} activos en una sola transacción: si algo falla, no se importa ninguno.
          </p>
        </div>
        <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {resumen.map((r) => (
            <div key={r.label} className="min-w-0">
              <dt className="text-xs font-medium uppercase text-muted-foreground">{r.label}</dt>
              <dd className="text-sm font-medium text-foreground">{r.value}</dd>
            </div>
          ))}
        </dl>

        {confirming && <OperationProgress id="confirm-progress" label="Ejecutando la importación atómica…" value={progress} />}

        {disabled && disabledReason && !confirming && (
          <Message severity="warn" className="w-full justify-start" text={disabledReason} />
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-start">
          <Button
            type="button"
            label="Confirmar Importación Atómica"
            icon={primeIcon('pi pi-check-circle')}
            loading={confirming}
            disabled={disabled || confirming}
            onClick={onConfirm}
            className="min-h-11 w-full sm:w-auto"
          />
        </div>
      </div>
    </Card>
  );
}

export interface ImportResultProps {
  resultado: ConfirmacionLoteDTO;
  laboratorio: string;
  onDownloadPdf: () => void;
  onImportAnother: () => void;
}

export function ImportResult({ resultado, laboratorio, onDownloadPdf, onImportAnother }: ImportResultProps) {
  return (
    <Card className="rounded-brand border border-border shadow-card">
      <SuccessState
        title={`Importación completada: ${resultado.activos_creados} activos creados`}
        description="El lote se registró de forma atómica y quedó trazado en la auditoría WORM. Descarga las etiquetas QR para rotular los bienes."
        receiptCode={resultado.hash_lote.slice(0, 16)}
        summary={[
          { label: 'Laboratorio destino', value: laboratorio },
          { label: 'Activos creados', value: String(resultado.activos_creados) },
          { label: 'Confirmado el', value: formatDateTime(resultado.confirmado_en) }
        ]}
        primaryAction={{ label: 'Descargar etiquetas QR (PDF)', onClick: onDownloadPdf }}
        secondaryAction={{ label: 'Ir al inventario', href: '/activos' }}
      />
      <div className="flex justify-center pb-4">
        <Button type="button" label="Importar otro lote" icon={primeIcon('pi pi-plus')} text onClick={onImportAnother} className="min-h-11" />
      </div>
    </Card>
  );
}
