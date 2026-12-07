'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-008 · CMP-007 (parte modal) — Dialog post-alta con la etiqueta QR institucional.
 * RF-007, RF-008: tras 201 Created consulta GET /api/v1/activos/:id/qr y permite imprimir,
 * ir a la ficha (/activos/{id}) o registrar otro activo.
 */
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Image } from 'primereact/image';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { describeError } from '../../adapters/adapter-core';
import type { CrearActivoResultado, QrEtiquetaDTO } from '../../adapters/assets.adapter';

export interface QrState {
  loading: boolean;
  data: QrEtiquetaDTO | null;
  error: unknown;
}

interface Props {
  creado: CrearActivoResultado | null;
  qr: QrState;
  onRetryQr: () => void;
  onPrint: (qr: QrEtiquetaDTO) => void;
  onGoToDetail: () => void;
  onRegisterAnother: () => void;
}

export function QrLabelDialog({ creado, qr, onRetryQr, onPrint, onGoToDetail, onRegisterAnother }: Props) {
  const footer = (
    <div className="flex flex-col gap-2 md:flex-row md:justify-end">
      <Button
        type="button"
        label="Registrar otro"
        icon={primeIcon('pi pi-plus')}
        severity="secondary"
        outlined
        onClick={onRegisterAnother}
        className="min-h-11 w-full md:w-auto"
      />
      <Button
        type="button"
        label="Imprimir etiqueta"
        icon={primeIcon('pi pi-print')}
        severity="secondary"
        onClick={() => qr.data && onPrint(qr.data)}
        disabled={!qr.data}
        className="min-h-11 w-full md:w-auto"
      />
      <Button
        type="button"
        label="Ir a la ficha"
        icon={primeIcon('pi pi-arrow-right')}
        iconPos="right"
        onClick={onGoToDetail}
        autoFocus
        className="min-h-11 w-full md:w-auto"
      />
    </div>
  );

  return (
    <Dialog
      visible={creado !== null}
      onHide={onGoToDetail}
      header="Activo registrado — Etiqueta QR"
      modal
      dismissableMask={false}
      closable={false}
      closeOnEscape={false}
      draggable={false}
      resizable={false}
      footer={footer}
      style={{ width: '520px' }}
      breakpoints={{ '768px': '95vw' }}
    >
      {creado ? (
        <div className="flex flex-col gap-4" aria-live="polite">
          <Message
            severity="success"
            className="w-full justify-start"
            text={`El activo ${creado.codigo_institucional} quedó registrado como Operativo · Disponible · Activo.`}
          />
          <dl className="grid grid-cols-1 gap-2 text-sm md:grid-cols-[auto_1fr] md:gap-x-4">
            <dt className="text-muted-foreground">Identificador (UUID v4)</dt>
            <dd className="break-all font-mono text-foreground">{creado.id}</dd>
            <dt className="text-muted-foreground">Código institucional</dt>
            <dd className="font-mono text-foreground">{creado.codigo_institucional}</dd>
          </dl>

          {qr.loading ? (
            <div className="flex flex-col items-center gap-2" aria-busy="true">
              <Skeleton width="12.5rem" height="12.5rem" />
              <Skeleton width="10rem" height="1rem" />
            </div>
          ) : qr.data ? (
            <figure className="flex flex-col items-center gap-2 rounded-md border border-border bg-background p-4">
              <Image src={qr.data.imagen_url} alt={`Etiqueta QR del activo ${qr.data.codigo_institucional}`} width="200" />
              <figcaption className="flex flex-col items-center gap-2 text-center">
                <span className="font-mono text-base font-semibold text-foreground">{qr.data.codigo_institucional}</span>
                <a
                  href={qr.data.url_publica}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-sm text-primary underline"
                >
                  {qr.data.url_publica}
                </a>
              </figcaption>
            </figure>
          ) : (
            <Message
              severity="warn"
              className="w-full justify-start"
              content={
                <div className="flex w-full flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <span>
                    El activo se registró, pero no se pudo obtener la etiqueta: {describeError(qr.error).detail}
                    {describeError(qr.error).traceId ? ` (traceId ${describeError(qr.error).traceId})` : ''}
                  </span>
                  <Button type="button" label="Reintentar" icon={primeIcon('pi pi-refresh')} text size="small" onClick={onRetryQr} />
                </div>
              }
            />
          )}
        </div>
      ) : null}
    </Dialog>
  );
}
