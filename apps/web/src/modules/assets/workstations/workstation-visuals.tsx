'use client';

/**
 * Visuales y hooks de SCR-016 (RF-056, RF-053). Estado de estación siempre con
 * icono + texto + color (WCAG 1.4.1).
 */
import React, { useEffect, useRef } from 'react';
import { Tag } from 'primereact/tag';
import { AlertTriangle, PowerOff, Wifi } from 'lucide-react';
import type { EstadoEstacion, MotivoAlerta } from '../adapters/workstations-telemetry.types';

export const ESTADO_LABEL: Record<EstadoEstacion, string> = {
  EN_LINEA: 'En línea',
  APAGADA: 'Apagada',
  ALERTA: 'Alerta'
};

export const MOTIVO_LABEL: Record<MotivoAlerta, string> = {
  DISCO_BAJO: 'Disco con menos de 10 % libre',
  HEARTBEAT_VENCIDO: 'Sin señal hace más de 15 min'
};

export const ESTADO_BORDER: Record<EstadoEstacion, string> = {
  EN_LINEA: 'border-l-utility-success',
  APAGADA: 'border-l-gray-400',
  ALERTA: 'border-l-utility-error'
};

export function EstadoEstacionTag({ estado, className = '' }: { estado: EstadoEstacion; className?: string }) {
  const icon =
    estado === 'EN_LINEA' ? (
      <Wifi aria-hidden="true" className="mr-1 h-3.5 w-3.5" />
    ) : estado === 'APAGADA' ? (
      <PowerOff aria-hidden="true" className="mr-1 h-3.5 w-3.5" />
    ) : (
      <AlertTriangle aria-hidden="true" className="mr-1 h-3.5 w-3.5" />
    );
  const severity = estado === 'EN_LINEA' ? 'success' : estado === 'APAGADA' ? 'secondary' : 'danger';
  return <Tag severity={severity} icon={icon} value={ESTADO_LABEL[estado]} className={`whitespace-nowrap text-xs font-semibold ${className}`.trim()} />;
}

/** Antigüedad del heartbeat en minutos. */
export function heartbeatText(minutos: number | null): string {
  if (minutos === null) return 'Sin lecturas';
  if (minutos < 1) return 'hace < 1 min';
  return `hace ${minutos.toLocaleString('es-PE')} min`;
}

/** Intervalo de sincronización periódica (CMP-001). */
export const POLLING_MS = 30_000;

/**
 * Ejecuta `callback` cada `intervalMs` sin recargar la página. Se pausa cuando
 * la pestaña está oculta y, al volver, sincroniza de inmediato. Limpia al desmontar.
 */
export function usePolling(callback: () => void, intervalMs: number, enabled: boolean): void {
  const cbRef = useRef(callback);
  cbRef.current = callback;
  useEffect(() => {
    if (!enabled) return;
    let id: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      if (id === undefined) id = setInterval(() => cbRef.current(), intervalMs);
    };
    const stop = () => {
      if (id !== undefined) {
        clearInterval(id);
        id = undefined;
      }
    };
    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        cbRef.current();
        start();
      }
    };
    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [intervalMs, enabled]);
}
