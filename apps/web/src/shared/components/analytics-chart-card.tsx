'use client';

import React, { useMemo, useState } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';
import type { DashboardTrendPointDTO } from '@/modules/analytics/adapters/analytics.adapter';

export interface AnalyticsChartCardProps {
  title?: string;
  subtitle?: string;
  data: DashboardTrendPointDTO[];
  loading?: boolean;
}

type ChartMode = 'BAR' | 'LINE';

export function AnalyticsChartCard({
  title = 'Tendencia Operativa de Incidencias',
  subtitle,
  data,
  loading = false
}: AnalyticsChartCardProps) {
  const [mode, setMode] = useState<ChartMode>('BAR');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxY = useMemo(() => {
    if (data.length === 0) return 20;
    const peak = Math.max(
      ...data.map((d) => Math.max(d.registradas, d.resueltas, Math.round(d.registradas * 1.1)))
    );
    return Math.max(10, Math.ceil(peak / 5) * 5);
  }, [data]);

  const yTicks = useMemo(
    () => [0, Math.round(maxY * 0.25), Math.round(maxY * 0.5), Math.round(maxY * 0.75), maxY],
    [maxY]
  );

  if (loading) {
    return (
      <section className="bg-card border border-border rounded-2xl p-6 space-y-4 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="h-5 w-52 rounded bg-muted" />
          <div className="h-8 w-40 rounded-lg bg-muted" />
        </div>
        <div className="h-60 w-full rounded-xl bg-muted/70" />
      </section>
    );
  }

  const width = 920;
  const height = 240;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getY = (val: number) => padTop + plotH - (Math.min(val, maxY) / maxY) * plotH;

  return (
    <section
      aria-label={title}
      className="bg-card border border-border rounded-2xl p-6 space-y-5"
    >
      {/* Header del Gráfico */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Leyenda horizontal con puntos de color */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: 'var(--chart-series-primary)' }}
                aria-hidden="true"
              />
              <span>Resueltas</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: 'var(--chart-series-secondary)' }}
                aria-hidden="true"
              />
              <span>Registradas</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: 'var(--chart-series-tertiary)' }}
                aria-hidden="true"
              />
              <span>En Curso</span>
            </span>
          </div>

          {/* Selector Barras / Líneas */}
          <div
            role="tablist"
            aria-label="Tipo de gráfico"
            className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5 gap-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'BAR'}
              onClick={() => setMode('BAR')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                mode === 'BAR'
                  ? 'bg-card text-foreground shadow-xs dark:bg-control-hover dark:text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Barras</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'LINE'}
              onClick={() => setMode('LINE')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                mode === 'LINE'
                  ? 'bg-card text-foreground shadow-xs dark:bg-control-hover dark:text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Líneas</span>
            </button>
          </div>
        </div>
      </div>

      {/* Área SVG */}
      {data.length === 0 ? (
        <div className="h-56 flex items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
          Sin serie temporal disponible para el período seleccionado.
        </div>
      ) : (
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-60 overflow-visible"
            role="img"
            aria-label="Gráfico de evolución de incidencias"
          >
            {/* Líneas de grilla horizontales */}
            {yTicks.map((tick) => {
              const y = getY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="var(--chart-grid)"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="var(--chart-axis)"
                    fontSize="11"
                    className="tabular-nums"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {mode === 'BAR' ? (
              data.map((point, idx) => {
                const slotW = plotW / data.length;
                const barW = Math.min(34, slotW * 0.48);
                const cx = padLeft + slotW * idx + slotW / 2;
                const x = cx - barW / 2;

                const resolvedH = (point.resueltas / maxY) * plotH;
                const pendingVal = Math.max(0, point.registradas - point.resueltas);
                const pendingH = (pendingVal / maxY) * plotH;

                const yResolved = padTop + plotH - resolvedH;
                const yPending = yResolved - pendingH;

                return (
                  <g
                    key={point.etiqueta}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    {hoveredIdx === idx && (
                      <rect
                        x={cx - slotW * 0.42}
                        y={padTop}
                        width={slotW * 0.84}
                        height={plotH}
                        rx={8}
                        fill="var(--chart-hover)"
                      />
                    )}
                    {/* Base: Resueltas */}
                    <rect
                      x={x}
                      y={yResolved}
                      width={barW}
                      height={Math.max(2, resolvedH)}
                      rx={pendingVal === 0 ? 6 : 0}
                      fill="var(--chart-series-primary)"
                    />
                    {/* Tope apilado: En curso / pendientes */}
                    {pendingVal > 0 && (
                      <rect
                        x={x}
                        y={yPending}
                        width={barW}
                        height={Math.max(2, pendingH)}
                        rx={6}
                        fill="var(--chart-series-tertiary)"
                      />
                    )}
                    <text
                      x={cx}
                      y={height - 8}
                      textAnchor="middle"
                      fill="var(--chart-axis)"
                      fontSize="11"
                    >
                      {point.etiqueta}
                    </text>
                  </g>
                );
              })
            ) : (
              <>
                {(['registradas', 'resueltas'] as const).map((key, seriesIdx) => {
                  const pts = data
                    .map((p, idx) => {
                      const slotW = plotW / data.length;
                      const cx = padLeft + slotW * idx + slotW / 2;
                      const val = p[key];
                      return `${cx},${getY(val)}`;
                    })
                    .join(' ');
                  return (
                    <polyline
                      key={key}
                      fill="none"
                      stroke={
                        seriesIdx === 0
                          ? 'var(--chart-series-secondary)'
                          : 'var(--chart-series-primary)'
                      }
                      strokeWidth="2.25"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={pts}
                    />
                  );
                })}
                {data.map((point, idx) => {
                  const slotW = plotW / data.length;
                  const cx = padLeft + slotW * idx + slotW / 2;
                  return (
                    <g
                      key={point.etiqueta}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={cx}
                        cy={getY(point.registradas)}
                        r="3.5"
                        fill="var(--chart-series-secondary)"
                      />
                      <circle
                        cx={cx}
                        cy={getY(point.resueltas)}
                        r="3.5"
                        fill="var(--chart-series-primary)"
                      />
                      <text
                        x={cx}
                        y={height - 8}
                        textAnchor="middle"
                        fill="var(--chart-axis)"
                        fontSize="11"
                      >
                        {point.etiqueta}
                      </text>
                    </g>
                  );
                })}
              </>
            )}
          </svg>

          {/* Tooltip flotante adaptativo */}
          {hoveredIdx !== null && data[hoveredIdx] && (
            <div className="mt-2 sm:mt-0 sm:absolute sm:top-2 sm:right-2 rounded-xl bg-popover border border-border px-3.5 py-2.5 text-xs shadow-xl pointer-events-none">
              <p className="font-semibold text-foreground mb-1">
                {data[hoveredIdx].etiqueta}
              </p>
              <div className="space-y-0.5 text-muted-foreground tabular-nums">
                <p>
                  Resueltas: <span className="text-foreground font-medium">{data[hoveredIdx].resueltas}</span>
                </p>
                <p>
                  Registradas: <span className="text-foreground font-medium">{data[hoveredIdx].registradas}</span>
                </p>
                <p>
                  MTTR: <span className="text-foreground font-medium">{data[hoveredIdx].mttrHoras.toFixed(1)}h</span>
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
