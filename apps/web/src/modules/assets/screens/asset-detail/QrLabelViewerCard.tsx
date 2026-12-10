'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-009 · CMP-005 QrLabelViewerCard (RF-010).
 * Vista previa de la etiqueta QR (`Image` con preview), código institucional, URL
 * pública copiable, descarga SVG e impresión de etiqueta. El QR solo codifica el
 * `token_publico_qr` (sin datos confidenciales). La imagen del stub es una vista
 * previa: el QR escaneable definitivo lo genera el backend (GET /activos/:id/qr).
 */
import React, { useState } from 'react';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Image } from 'primereact/image';
import { InputText } from 'primereact/inputtext';
import { Message } from 'primereact/message';
import type { QrEtiquetaDTO } from '../../adapters/assets.adapter';
import { downloadBlob } from '../../lib/files';

export interface QrLabelViewerCardProps {
  qr: QrEtiquetaDTO;
  onCopied: () => void;
  onActionError: (error: unknown) => void;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

export function QrLabelViewerCard({ qr, onCopied, onActionError }: QrLabelViewerCardProps) {
  const [downloading, setDownloading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const alt = `Código QR institucional del activo ${qr.codigo_institucional}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(qr.url_publica);
      onCopied();
    } catch (error) {
      onActionError(error);
    }
  };

  const download = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const blob = await (await fetch(qr.imagen_url)).blob();
      downloadBlob(blob, `qr-${qr.codigo_institucional}.svg`);
    } catch (error) {
      onActionError(error);
    } finally {
      setDownloading(false);
    }
  };

  const print = () => {
    if (printing) return;
    setPrinting(true);
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    const codigo = escapeHtml(qr.codigo_institucional);
    iframe.srcdoc = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Etiqueta ${codigo}</title>
<style>@page{size:60mm 70mm;margin:4mm}body{margin:0;font-family:sans-serif;text-align:center}img{width:50mm;height:auto}p{margin:2mm 0 0;font-size:9pt}</style>
</head><body><img src="${escapeHtml(qr.imagen_url)}" alt="${escapeHtml(alt)}"><p>Universidad Nacional de San Cristóbal de Huamanga</p></body></html>`;
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (error) {
        onActionError(error);
      } finally {
        setTimeout(() => {
          iframe.remove();
          setPrinting(false);
        }, 1000);
      }
    };
    document.body.appendChild(iframe);
  };

  return (
    <Card className="mx-auto w-full max-w-xl shadow-sm" title="Etiqueta QR oficial" pt={{ title: { className: 'text-base' } }}>
      <div className="flex flex-col items-center gap-6">
        <div className="rounded-md border border-border bg-card p-4">
          <Image src={qr.imagen_url} alt={alt} width="224" preview imageClassName="block h-auto w-56" />
        </div>
        <p className="font-mono text-lg font-semibold tabular-nums text-foreground">{qr.codigo_institucional}</p>

        <div className="flex w-full flex-col gap-2">
          <label htmlFor="qr-url-publica" className="text-sm font-medium text-foreground">
            URL pública de la ficha
          </label>
          <div className="p-inputgroup">
            <InputText
              id="qr-url-publica"
              value={qr.url_publica}
              readOnly
              className="min-w-0 font-mono text-base md:text-sm"
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button
              type="button"
              icon={primeIcon('pi pi-copy')}
              aria-label="Copiar URL pública"
              tooltip="Copiar"
              tooltipOptions={{ position: 'top' }}
              className="min-h-11 md:min-h-0"
              onClick={() => void copy()}
            />
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-start">
          <Button
            type="button"
            label="Imprimir etiqueta"
            icon={primeIcon('pi pi-print')}
            loading={printing}
            className="min-h-11 justify-center md:min-h-0"
            onClick={print}
          />
          <Button
            type="button"
            label="Descargar SVG"
            icon={primeIcon('pi pi-download')}
            outlined
            loading={downloading}
            className="min-h-11 justify-center md:min-h-0"
            onClick={() => void download()}
          />
        </div>

        <Message
          severity="info"
          className="w-full justify-start"
          text="Vista previa de la etiqueta. El QR escaneable definitivo lo genera el backend y solo codifica el token público, sin datos confidenciales."
        />
      </div>
    </Card>
  );
}
