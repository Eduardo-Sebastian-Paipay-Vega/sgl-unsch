'use client';

import React from 'react';
import type { SgaCodigo, SgaPictogramaDTO } from '../../adapters/support-sst-loans.adapter';

/**
 * Símbolos vectoriales internos del rombo SGA (UN GHS).
 * Usan exclusivamente `currentColor` para respetar la regla de cero hex hardcoded.
 */
function SgaInnerGlyph({ codigo }: { codigo: SgaCodigo }) {
  switch (codigo) {
    case 'GHS02': // Llama (Inflamable)
      return (
        <path
          d="M16 9c1.2 2.2 3.2 3.4 3.2 5.9a3.2 3.2 0 0 1-6.4 0c0-1.1.4-2.1 1.1-3 .2 1 .8 1.5 1.4 1.6-.2-1.6.1-3.1.7-4.5Zm-4.5 11.5h9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'GHS05': // Corrosión
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 11l3-1.5M22 11l-3-1.5" />
          <path d="M12.5 13.5v2.5M19.5 13.5v2.5" />
          <path d="M9.5 19.5h5.5M17 19.5h5.5" />
        </g>
      );
    case 'GHS06': // Calavera / Toxicidad aguda
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="16" cy="14" r="3.2" />
          <path d="M14.5 17.2v1.6h3v-1.6M11 20.5l10-3M21 20.5l-10-3" />
        </g>
      );
    case 'GHS07': // Signo de exclamación (Irritante / Nocivo)
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M16 10.5v6.5" />
          <circle cx="16" cy="20.5" r="0.9" fill="currentColor" stroke="none" />
        </g>
      );
    case 'GHS08': // Peligro para la salud
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="16" cy="11.5" r="1.8" />
          <path d="M12.5 20.5v-3.2c0-1.5 1.5-2.6 3.5-2.6s3.5 1.1 3.5 2.6v3.2" />
          <path d="M16 15l1.3 1.8-1.3 1.8-1.3-1.8Z" />
        </g>
      );
    case 'GHS09': // Peligro ambiental
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 19.5v-5m0 0-2-2m2 2 2-1.5" />
          <path d="M10 20.5h12" />
          <path d="M16.5 18.5c1.5-1 3-.8 4.2.5-1.2 1.1-2.7 1.2-4.2-.5Z" />
        </g>
      );
  }
}

export interface SgaPictogramBadgeProps {
  pictograma: SgaPictogramaDTO;
  /** Muestra la descripción completa de riesgo además de código y etiqueta visible. */
  showDescription?: boolean;
}

/**
 * Insignia accesible WCAG para pictogramas SGA (Sistema Globalmente Armonizado).
 * Nunca depende solo del icono o color: siempre renderiza código `GHSxx` + etiqueta visible.
 */
export function SgaPictogramBadge({
  pictograma,
  showDescription = true
}: SgaPictogramBadgeProps) {
  return (
    <div className="flex items-start gap-2.5 rounded-brand border border-gray-200 bg-accent-ivory px-2.5 py-2">
      <svg
        viewBox="0 0 32 32"
        className="h-8 w-8 shrink-0 text-utility-error"
        aria-hidden="true"
        focusable="false"
      >
        <polygon
          points="16,2 30,16 16,30 2,16"
          className="fill-white"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <g className="text-gray-900">
          <SgaInnerGlyph codigo={pictograma.codigo} />
        </g>
      </svg>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded bg-brand-primary px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
            {pictograma.codigo}
          </span>
          <span className="text-xs font-semibold text-gray-900">{pictograma.etiqueta}</span>
        </div>
        {showDescription ? (
          <p className="mt-1 text-xs leading-snug text-gray-700">{pictograma.descripcionRiesgo}</p>
        ) : null}
      </div>
    </div>
  );
}
