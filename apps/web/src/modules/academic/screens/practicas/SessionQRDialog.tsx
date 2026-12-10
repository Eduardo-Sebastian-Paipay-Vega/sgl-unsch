'use client';

import React from 'react';
import { Dialog } from 'primereact/dialog';
import { Image } from 'primereact/image';
import { Button } from 'primereact/button';
import { RefreshCw, ScanLine } from 'lucide-react';
import { buildSessionQrDataUrl } from '../../lib/hooks';
import type { SesionPracticaDTO } from '../../adapters/academic.adapter';

export interface SessionQRDialogProps {
  visible: boolean;
  session: SesionPracticaDTO | null;
  loading: boolean;
  onHide: () => void;
  onRegenerateQr: () => Promise<void>;
  onSimulateStudentScan: () => Promise<void>;
}

export function SessionQRDialog({
  visible,
  session,
  loading,
  onHide,
  onRegenerateQr,
  onSimulateStudentScan
}: SessionQRDialogProps) {
  const qrUrl = session ? buildSessionQrDataUrl(session.qr_token) : '';

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      header="Proyección de QR de Asistencia"
      dismissableMask={false}
      modal
      className="w-[95vw] max-w-[400px]"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            label="Regenerar QR"
            outlined
            loading={loading}
            icon={<RefreshCw className="w-4 h-4 mr-1.5" aria-hidden="true" />}
            onClick={() => void onRegenerateQr()}
            className="min-h-[44px]"
          />
          <Button
            type="button"
            label="Simular escaneo QR"
            loading={loading}
            icon={<ScanLine className="w-4 h-4 mr-1.5" aria-hidden="true" />}
            onClick={() => void onSimulateStudentScan()}
            className="min-h-[44px]"
          />
        </div>
      }
    >
      {session && (
        <div className="flex flex-col items-center text-center gap-4 py-2">
          <p className="text-sm text-muted-foreground">
            {session.tema_practica}
          </p>
          <div className="p-3 bg-card border border-border rounded-2xl shadow-sm">
            <Image
              src={qrUrl}
              alt={`Código QR para la sesión ${session.qr_token}`}
              width="200"
              height="200"
            />
          </div>
          <div className="bg-muted px-4 py-2 rounded-xl border border-border">
            <span className="text-xs text-muted-foreground block">
              Código de sesión activo
            </span>
            <span className="font-mono font-bold text-base tracking-wider text-foreground tabular-nums">
              {session.qr_token}
            </span>
          </div>
        </div>
      )}
    </Dialog>
  );
}
