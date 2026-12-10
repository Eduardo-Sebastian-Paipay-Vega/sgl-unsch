'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { StatusBadge, type StatusBadgeVariant } from './status-badge';

export interface DataTableRowItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  avatarText: string;
  statusLabel: string;
  statusVariant: StatusBadgeVariant;
  timestamp: string;
  href?: string;
}

export interface DataTableCardProps {
  title: string;
  countBadge?: string;
  rows: DataTableRowItem[];
  pageSize?: number;
  loading?: boolean;
  emptyMessage?: string;
}

const AVATAR_TONES = [
  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/25',
  'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25',
  'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/25',
  'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/25'
];

export function DataTableCard({
  title,
  countBadge,
  rows,
  pageSize = 5,
  loading = false,
  emptyMessage = 'No hay registros recientes para mostrar.'
}: DataTableCardProps) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const visibleRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, safePage, pageSize]);

  if (loading) {
    return (
      <section className="bg-card border border-border rounded-2xl p-6 space-y-4 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="h-5 w-48 rounded bg-muted" />
          <div className="h-7 w-7 rounded-lg bg-muted" />
        </div>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-12 w-full rounded-lg bg-muted/70" />
        ))}
      </section>
    );
  }

  return (
    <section
      aria-label={title}
      className="bg-card border border-border rounded-2xl p-6 flex flex-col justify-between gap-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-base font-semibold text-foreground truncate">{title}</h2>
          {countBadge && (
            <StatusBadge
              variant="neutral"
              size="small"
              showDot={false}
              label={countBadge}
            />
          )}
        </div>
        <button
          type="button"
          aria-label="Opciones de tabla"
          className="w-8 h-8 rounded-lg border border-border bg-muted/60 hover:bg-accent text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors shrink-0"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* Tabla limpia sin bordes verticales */}
      {rows.length === 0 ? (
        <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
          {emptyMessage}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <th className="py-2.5 pr-4">Incidencia / Laboratorio</th>
                <th className="py-2.5 px-3">Código</th>
                <th className="py-2.5 px-3">Estado</th>
                <th className="py-2.5 pl-3 text-right">Registro</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row, idx) => {
                const avatarTone = AVATAR_TONES[idx % AVATAR_TONES.length];
                return (
                  <tr
                    key={row.id}
                    className="border-b border-border/60 last:border-b-0 hover:bg-accent/50 transition-colors"
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full border flex items-center justify-center text-[11px] font-semibold shrink-0 ${avatarTone}`}
                          aria-hidden="true"
                        >
                          {row.avatarText}
                        </div>
                        <div className="min-w-0">
                          {row.href ? (
                            <Link
                              href={row.href}
                              className="text-sm font-medium text-foreground hover:text-brand-primary hover:underline block truncate max-w-[300px]"
                            >
                              {row.title}
                            </Link>
                          ) : (
                            <p className="text-sm font-medium text-foreground truncate max-w-[300px]">
                              {row.title}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground truncate max-w-[300px]">
                            {row.subtitle}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs font-mono text-muted-foreground tabular-nums whitespace-nowrap">
                      {row.code}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <StatusBadge
                        variant={row.statusVariant}
                        size="small"
                        label={row.statusLabel}
                      />
                    </td>
                    <td className="py-3 pl-3 text-right text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                      {row.timestamp}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Paginación minimalista */}
      {rows.length > pageSize && (
        <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando {(safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, rows.length)} de {rows.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Página anterior"
              className="w-7 h-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                aria-current={p === safePage ? 'page' : undefined}
                className={`w-7 h-7 rounded-full text-xs tabular-nums transition-colors ${
                  p === safePage
                    ? 'bg-brand-primary text-primary-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                }`}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Página siguiente"
              className="w-7 h-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent disabled:opacity-40"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
