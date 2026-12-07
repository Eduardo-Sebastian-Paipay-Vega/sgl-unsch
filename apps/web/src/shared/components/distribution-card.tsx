'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { StatusBadge, type StatusBadgeVariant } from './status-badge';

export interface DistributionSegment {
  id: string;
  label: string;
  count: number;
  colorClass: string;
  dotClass: string;
}

export interface DistributionCardProps {
  title: string;
  totalValue: string | number;
  totalUnit?: string;
  deltaBadge?: {
    label: string;
    variant: StatusBadgeVariant;
  };
  segments: DistributionSegment[];
  actionLabel?: string;
  actionHref?: string;
  loading?: boolean;
}

export function DistributionCard({
  title,
  totalValue,
  totalUnit,
  deltaBadge,
  segments,
  actionLabel = 'Ver detalle',
  actionHref = '/activos',
  loading = false
}: DistributionCardProps) {
  if (loading) {
    return (
      <section className="bg-card border border-border rounded-2xl p-6 flex flex-col justify-between gap-5 animate-pulse">
        <div className="space-y-2">
          <div className="h-4 w-36 rounded bg-muted" />
          <div className="h-8 w-28 rounded bg-muted" />
        </div>
        <div className="h-2 w-full rounded-full bg-muted" />
        <div className="space-y-2.5">
          <div className="h-4 w-full rounded bg-muted" />
          <div className="h-4 w-full rounded bg-muted" />
          <div className="h-4 w-full rounded bg-muted" />
        </div>
        <div className="h-10 w-full rounded-xl bg-muted" />
      </section>
    );
  }

  const totalCount = Math.max(
    1,
    segments.reduce((acc, s) => acc + s.count, 0)
  );

  return (
    <section
      aria-label={title}
      className="bg-card border border-border rounded-2xl p-6 flex flex-col justify-between gap-5"
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </h2>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-foreground tracking-tight tabular-nums">
                {totalValue}
              </span>
              {totalUnit && <span className="text-sm text-muted-foreground">{totalUnit}</span>}
            </div>
            {deltaBadge && (
              <StatusBadge
                variant={deltaBadge.variant}
                size="small"
                showDot={false}
                label={deltaBadge.label}
              />
            )}
          </div>
        </div>

        {/* Barra segmentada horizontal delgada */}
        <div
          className="h-2 w-full rounded-full overflow-hidden flex gap-0.5 bg-muted"
          role="img"
          aria-label="Distribución proporcional del parque"
        >
          {segments.map((seg) => {
            const pct = (seg.count / totalCount) * 100;
            if (pct <= 0) return null;
            return (
              <div
                key={seg.id}
                className={`h-full ${seg.colorClass}`}
                style={{ width: `${pct}%` }}
                title={`${seg.label}: ${seg.count}`}
              />
            );
          })}
        </div>

        {/* Lista de desglose */}
        <ul className="space-y-2.5 pt-1">
          {segments.map((seg) => {
            const pct = Math.round((seg.count / totalCount) * 100);
            return (
              <li
                key={seg.id}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 text-foreground/85 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${seg.dotClass}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{seg.label}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="font-semibold text-foreground">
                    {seg.count.toLocaleString('es-PE')}
                  </span>
                  <span className="text-muted-foreground w-9 text-right">{pct}%</span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Botón inferior de ancho completo */}
      <Link
        href={actionHref}
        className="w-full h-10 rounded-xl border border-border hover:bg-accent text-foreground text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
      >
        <span>{actionLabel}</span>
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </Link>
    </section>
  );
}
