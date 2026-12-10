'use client';

/**
 * SCR-002 · `/qr/[codigo]` · RF-047 · CMP-005 (Loading)
 * Skeleton que replica CMP-001 (sello, código H1, Tags) + CMP-002 (6 filas clave-valor)
 * + CTA de 48 px, con las mismas alturas para CLS < 0.1. `visible=false` reserva el
 * espacio sin mostrarse (la carga menor a ~300 ms no parpadea).
 */
import React from 'react';
import { Skeleton } from 'primereact/skeleton';

export function QrFichaSkeleton({ visible }: { visible: boolean }) {
  return (
    <div
      className={`flex flex-col gap-6 ${visible ? '' : 'invisible'}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">Cargando la ficha pública del bien…</span>
      <div className="rounded-brand border border-border bg-card p-5 shadow-card">
        <div className="flex flex-col gap-4">
          <Skeleton width="16rem" height="1.25rem" />
          <div className="flex flex-col gap-2">
            <Skeleton width="8rem" height="1rem" />
            <Skeleton width="70%" height="2.5rem" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton width="11rem" height="1.75rem" borderRadius="999px" />
            <Skeleton width="10rem" height="1.75rem" borderRadius="999px" />
          </div>
        </div>
      </div>
      <div className="rounded-brand border border-border bg-card p-5 shadow-card">
        <Skeleton width="12rem" height="1.5rem" />
        <div className="mt-4 grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex min-h-14 flex-col justify-center gap-2 border-b border-border py-2">
              <Skeleton width="6rem" height="0.875rem" />
              <Skeleton width="80%" height="1.125rem" />
            </div>
          ))}
        </div>
      </div>
      <Skeleton height="3rem" className="w-full sm:w-72" />
    </div>
  );
}
