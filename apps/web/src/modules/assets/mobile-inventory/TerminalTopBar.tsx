'use client';

/**
 * CMP-001 — TerminalTopBar (RF-065). Sala objetivo (Dropdown con filtro), estado de red
 * ONLINE/OFFLINE (Tag icono + texto) y «Descargar base local» (48 px) deshabilitado sin red.
 */
import React from 'react';
import { Toolbar } from 'primereact/toolbar';
import { Dropdown } from 'primereact/dropdown';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { Skeleton } from 'primereact/skeleton';
import { CloudDownload, ScanLine, Wifi, WifiOff } from 'lucide-react';
import type { LaboratorioTerminalDTO } from '../adapters/mobile-inventory.types';
import { formatDateTime } from '../ops-shared/components';

export function TerminalTopBar({
  labs,
  labsLoading,
  labId,
  onLabChange,
  online,
  lastDownload,
  isDownloading,
  onDownload,
  disabled
}: {
  labs: LaboratorioTerminalDTO[];
  labsLoading: boolean;
  labId: string | null;
  onLabChange: (id: string) => void;
  online: boolean;
  lastDownload: string | null;
  isDownloading: boolean;
  onDownload: () => void;
  disabled?: boolean;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-gray-700 bg-gray-900">
      <Toolbar
        className="!rounded-none !border-0 !bg-transparent px-4 py-3 flex-col items-stretch gap-3 md:flex-row md:items-center"
        start={
          <div className="flex min-w-0 items-center gap-3">
            <ScanLine className="h-7 w-7 shrink-0 text-gold" aria-hidden="true" />
            <div className="min-w-0">
              <h1 className="font-heading text-lg font-bold leading-tight text-accent-ivory">Inventario móvil</h1>
              <p className="text-xs text-gray-300 tabular-nums">SCR-037 · RF-065 · Terminal offline</p>
            </div>
            <span className="ml-auto md:hidden" aria-live="polite">
              <NetworkTag online={online} />
            </span>
          </div>
        }
        end={
          <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row md:items-center md:gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="terminal-lab" className="sr-only">
                Sala o laboratorio a inventariar
              </label>
              {labsLoading ? (
                <Skeleton height="48px" width="18rem" className="max-w-full" />
              ) : (
                <Dropdown
                  inputId="terminal-lab"
                  value={labId}
                  options={labs.map((l) => ({ label: `${l.codigo_sala} — ${l.nombre_lab}`, value: l.id }))}
                  onChange={(e) => onLabChange(e.value as string)}
                  filter
                  filterBy="label"
                  placeholder="Seleccione la sala"
                  emptyFilterMessage="Ninguna sala coincide"
                  emptyMessage="Sin salas disponibles"
                  disabled={disabled}
                  className="w-full min-h-[48px] md:w-[20rem] [&_.p-dropdown-label]:flex [&_.p-dropdown-label]:items-center [&_.p-dropdown-label]:text-base"
                  panelClassName="max-w-[95vw]"
                />
              )}
            </div>
            <span className="hidden md:inline-flex" aria-live="polite">
              <NetworkTag online={online} />
            </span>
            <div className="flex flex-col gap-1">
              <Button
                type="button"
                label="Descargar base local"
                outlined
                icon={<CloudDownload className="mr-2 h-5 w-5" aria-hidden="true" />}
                onClick={onDownload}
                loading={isDownloading}
                disabled={!online || !labId || isDownloading || disabled}
                aria-describedby="terminal-download-hint"
                className="min-h-[48px] w-full !border-gold !text-gold md:w-auto"
              />
              <span id="terminal-download-hint" className="text-xs text-gray-300 tabular-nums">
                {!online
                  ? 'Requiere conexión para descargar.'
                  : lastDownload
                    ? `Última descarga: ${formatDateTime(lastDownload)}`
                    : 'Sin base local descargada para esta sala.'}
              </span>
            </div>
          </div>
        }
      />
    </header>
  );
}

export function NetworkTag({ online }: { online: boolean }) {
  return online ? (
    <Tag severity="success" icon={<Wifi className="mr-1.5 h-4 w-4" aria-hidden="true" />} value="ONLINE · En línea" className="whitespace-nowrap px-3 py-1.5 text-sm" />
  ) : (
    <Tag severity="warning" icon={<WifiOff className="mr-1.5 h-4 w-4" aria-hidden="true" />} value="OFFLINE · Sin conexión" className="whitespace-nowrap px-3 py-1.5 text-sm" />
  );
}
