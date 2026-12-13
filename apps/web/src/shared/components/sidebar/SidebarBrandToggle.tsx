'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

interface SidebarBrandToggleProps {
  collapsed: boolean;
  institutionCode: string;
  onExpand: () => void;
  onCollapse: () => void;
  onNavigate?: () => void;
  /** Tooltip externo (portal) para el modo colapsado. */
  onTooltipOpen?: (el: HTMLElement, immediate?: boolean) => void;
  onTooltipClose?: () => void;
  tooltipId?: string;
  tooltipActive?: boolean;
}

function BrandMark() {
  // Marca «U» sobre borgoña (propia del tema: se ve igual en claro y oscuro, sin píldora blanca).
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/unsch-labs-mark.svg" alt="" width={40} height={40} className="w-10 h-10 rounded-[11px]" />;
}

/**
 * Disparador unificado de marca (patrón «morphing trigger»):
 *  - Colapsado: el propio isotipo `U / Labs` expande el panel (no navega).
 *  - Expandido: el bloque de marca navega al inicio y un botón discreto a la derecha colapsa.
 */
export function SidebarBrandToggle({
  collapsed,
  institutionCode,
  onExpand,
  onCollapse,
  onNavigate,
  onTooltipOpen,
  onTooltipClose,
  tooltipId,
  tooltipActive
}: SidebarBrandToggleProps) {
  if (collapsed) {
    return (
      <div className="h-16 shrink-0 border-b border-border flex items-center justify-center">
        <button
          type="button"
          onClick={onExpand}
          aria-label="Expandir barra lateral (Ctrl+B)"
          aria-describedby={tooltipActive ? tooltipId : undefined}
          onMouseEnter={(e) => onTooltipOpen?.(e.currentTarget)}
          onFocus={(e) => onTooltipOpen?.(e.currentTarget, true)}
          onMouseLeave={onTooltipClose}
          onBlur={onTooltipClose}
          className="group relative w-10 h-10 rounded-[11px] cursor-e-resize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        >
          <span className="absolute inset-0 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-0 group-hover:scale-90 group-focus-visible:opacity-0 group-focus-visible:scale-90 motion-reduce:transition-none">
            <BrandMark />
          </span>
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center rounded-[11px] bg-brand-tint text-brand-primary border border-brand-tint-border opacity-0 scale-90 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 motion-reduce:transition-none dark:text-rose-300"
          >
            <PanelLeftOpen className="w-5 h-5" />
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="h-16 px-3 shrink-0 border-b border-border flex items-center justify-between gap-2">
      <Link
        href="/inicio"
        onClick={onNavigate}
        aria-label={`UNSCH Labs · SGL ${institutionCode}, ir al inicio`}
        className="flex items-center gap-2.5 min-w-0 rounded-xl p-1 -m-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="shrink-0">
          <BrandMark />
        </span>
        <span className="min-w-0 flex flex-col leading-tight">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-[15px] font-bold tracking-tight text-foreground">UNSCH</span>
            <span aria-hidden="true" className="text-muted-foreground">•</span>
            <span className="px-1.5 py-px rounded-full bg-brand-tint border border-brand-tint-border text-brand-primary dark:text-rose-300 text-[10px] font-semibold">
              Labs
            </span>
          </span>
          <span className="text-[11px] text-muted-foreground whitespace-nowrap">Gestión de Laboratorios</span>
        </span>
      </Link>

      <motion.button
          key="collapse"
          type="button"
          onClick={onCollapse}
          aria-label="Colapsar barra lateral (Ctrl+B)"
          title="Colapsar barra lateral (Ctrl+B)"
          whileTap={{ scale: 0.92 }}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
      </motion.button>
    </div>
  );
}
