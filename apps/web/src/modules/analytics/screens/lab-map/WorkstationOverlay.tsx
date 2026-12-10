'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { OverlayPanel } from 'primereact/overlaypanel';
import { Dialog } from 'primereact/dialog';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import {
  CheckCircle2,
  XCircle,
  Wrench,
  Ban,
  ExternalLink,
  AlertTriangle,
  Monitor
} from 'lucide-react';
import type {
  LabWorkstationNodeDTO,
  WorkstationVisualState
} from '@/modules/analytics/adapters/iot-map.adapter';

export interface WorkstationOverlayProps {
  overlayRef: React.RefObject<OverlayPanel | null>;
  workstation: LabWorkstationNodeDTO | null;
  mobileVisible: boolean;
  onClose: () => void;
}

const STATE_BADGE: Record<
  WorkstationVisualState,
  { label: string; severity: 'success' | 'danger' | 'warning' | 'secondary'; icon: React.ReactNode }
> = {
  OPERATIVO: {
    label: 'Operativo',
    severity: 'success',
    icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  EN_FALLA: {
    label: 'En Falla',
    severity: 'danger',
    icon: <XCircle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  EN_MANTENIMIENTO: {
    label: 'En Mantenimiento',
    severity: 'warning',
    icon: <Wrench className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  },
  INHABILITADO: {
    label: 'Inhabilitado',
    severity: 'secondary',
    icon: <Ban className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  }
};

function WorkstationContent({
  workstation,
  onClose
}: {
  workstation: LabWorkstationNodeDTO;
  onClose: () => void;
}) {
  const badge = STATE_BADGE[workstation.estadoVisual];

  return (
    <div className="space-y-3 min-w-[260px] max-w-[340px]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Monitor className="w-4 h-4 text-brand-primary shrink-0" aria-hidden="true" />
            <h3 className="text-base font-bold text-foreground tabular-nums">
              Puesto {workstation.codigoPuesto}
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{workstation.etiqueta}</p>
        </div>
        <Tag
          severity={badge.severity}
          value={
            <span className="inline-flex items-center text-xs font-semibold">
              {badge.icon}
              <span>{badge.label}</span>
            </span>
          }
        />
      </div>

      <div className="text-xs text-muted-foreground bg-muted/40 rounded-lg px-3 py-2 border border-border flex items-center justify-between tabular-nums">
        <span>Coordenadas 2D</span>
        <strong className="text-foreground">
          X: {workstation.coordenadaX2d} · Y: {workstation.coordenadaY2d}
        </strong>
      </div>

      {workstation.activo ? (
        <div className="space-y-2 border-t border-border pt-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Código Institucional:</span>
            <strong className="text-foreground tabular-nums">
              {workstation.activo.codigoInstitucional}
            </strong>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Equipo:</span>
            <span className="text-foreground font-medium">
              {workstation.activo.marca} {workstation.activo.modelo}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Disponibilidad:</span>
            <span className="text-foreground font-medium">{workstation.activo.disponibilidad}</span>
          </div>
          {workstation.activo.ticketCodigo && (
            <div className="flex items-center justify-between gap-2 text-utility-error font-semibold">
              <span>Ticket Activo:</span>
              <span className="tabular-nums">{workstation.activo.ticketCodigo}</span>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground border-t border-border pt-2.5">
          Este puesto no tiene un activo TI asignado actualmente.
        </p>
      )}

      <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border">
        {workstation.activo && (
          <Link
            href={`/activos/${workstation.activo.activoId}`}
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-brand-primary text-primary-foreground text-xs font-semibold min-h-[44px] flex-1"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ver activo</span>
          </Link>
        )}
        <Link
          href="/incidencias"
          onClick={onClose}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card text-foreground text-xs font-semibold min-h-[44px] flex-1 hover:bg-muted/50"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-utility-warning" aria-hidden="true" />
          <span>Incidencias</span>
        </Link>
      </div>
    </div>
  );
}

export function WorkstationOverlay({
  overlayRef,
  workstation,
  mobileVisible,
  onClose
}: WorkstationOverlayProps) {
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  if (!workstation) {
    return <OverlayPanel ref={overlayRef} dismissable showCloseIcon />;
  }

  return (
    <>
      <OverlayPanel
        ref={overlayRef}
        dismissable
        showCloseIcon
        onHide={onClose}
        className="shadow-lg border border-border"
      >
        <WorkstationContent workstation={workstation} onClose={onClose} />
      </OverlayPanel>

      {isMobile && (
        <Dialog
          visible={mobileVisible}
          onHide={onClose}
          header={`Detalle · Puesto ${workstation.codigoPuesto}`}
          position="bottom"
          modal
          dismissableMask
          closeOnEscape
          className="w-[95vw] max-w-md"
          footer={
            <Button
              type="button"
              outlined
              label="Cerrar"
              onClick={onClose}
              className="min-h-[44px]"
            />
          }
        >
          <WorkstationContent workstation={workstation} onClose={onClose} />
        </Dialog>
      )}
    </>
  );
}
