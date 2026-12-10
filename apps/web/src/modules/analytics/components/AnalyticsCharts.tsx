'use client';

import React, { useMemo, useState } from 'react';
import { Card } from 'primereact/card';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Skeleton } from 'primereact/skeleton';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Table2, Eye, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { EmptyState } from '@/shared/components/empty-state';

export type ChartTone = 'brand' | 'gold' | 'success' | 'warning' | 'danger' | 'info';

const TONE_VAR: Record<ChartTone, string> = {
  brand: 'var(--brand-primary)',
  gold: 'var(--brand-accent)',
  success: 'var(--utilities-success)',
  warning: 'var(--utilities-warning)',
  danger: 'var(--utilities-error)',
  info: 'var(--utilities-info)'
};

/* ============================================================================
   1. Gráfico Lineal Interactivo (con umbral, leyenda conmutativa y tabla)
   ============================================================================ */

export interface LineSeriesInput {
  key: string;
  label: string;
  tone: ChartTone;
  values: number[];
  unit?: string;
}

export interface InteractiveLineChartProps {
  title: string;
  subtitle?: string;
  labels: string[];
  series: LineSeriesInput[];
  threshold?: { value: number; label: string };
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  ariaLabel: string;
  height?: number;
}

export function InteractiveLineChart({
  title,
  subtitle,
  labels,
  series,
  threshold,
  loading = false,
  emptyTitle = 'Sin datos de tendencia',
  emptyDescription = 'No existen registros en la ventana temporal seleccionada.',
  ariaLabel,
  height = 240
}: InteractiveLineChartProps) {
  const [hiddenKeys, setHiddenKeys] = useState<Record<string, boolean>>({});
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [showTable, setShowTable] = useState<boolean>(false);

  const visibleSeries = useMemo(
    () => series.filter((s) => !hiddenKeys[s.key]),
    [series, hiddenKeys]
  );

  const maxVal = useMemo(() => {
    const vals = visibleSeries.flatMap((s) => s.values);
    if (threshold) vals.push(threshold.value);
    const max = Math.max(1, ...vals);
    return Math.ceil(max * 1.12);
  }, [visibleSeries, threshold]);

  const toggleSeries = (key: string) => {
    setHiddenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (loading) {
    return (
      <Card className="border border-border shadow-sm">
        <div className="space-y-4">
          <Skeleton width="45%" height="1.25rem" />
          <Skeleton width="100%" height="15rem" borderRadius="12px" />
        </div>
      </Card>
    );
  }

  if (labels.length === 0 || series.length === 0) {
    return (
      <Card title={title} subTitle={subtitle} className="border border-border shadow-sm">
        <EmptyState variant="no-results" title={emptyTitle} description={emptyDescription} />
      </Card>
    );
  }

  const width = 640;
  const padL = 44;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const xStep = labels.length > 1 ? plotW / (labels.length - 1) : plotW / 2;

  const yPos = (v: number) => padT + plotH - (v / maxVal) * plotH;
  const xPos = (i: number) => (labels.length > 1 ? padL + i * xStep : padL + plotW / 2);

  return (
    <Card className="border border-border shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-foreground">{title}</h3>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        <Button
          type="button"
          text
          size="small"
          label={showTable ? 'Ver gráfico' : 'Ver tabla'}
          icon={<Table2 className="w-4 h-4 mr-1.5" aria-hidden="true" />}
          onClick={() => setShowTable((v) => !v)}
          className="min-h-[44px] self-start"
        />
      </div>

      {/* Leyenda conmutativa */}
      <div className="flex flex-wrap items-center gap-2 mb-3" role="group" aria-label="Series del gráfico">
        {series.map((s) => {
          const active = !hiddenKeys[s.key];
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={active}
              onClick={() => toggleSeries(s.key)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition min-h-[36px] ${
                active
                  ? 'bg-card border-border text-foreground shadow-sm'
                  : 'bg-muted border-border text-muted-foreground opacity-60 line-through'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: TONE_VAR[s.tone] }}
                aria-hidden="true"
              />
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {showTable ? (
        <div className="overflow-x-auto">
          <DataTable
            value={labels.map((lbl, idx) => {
              const row: Record<string, string | number> = { periodo: lbl };
              series.forEach((s) => {
                row[s.key] = s.values[idx] ?? 0;
              });
              return row;
            })}
            size="small"
            stripedRows
          >
            <Column field="periodo" header="Período" />
            {series.map((s) => (
              <Column
                key={s.key}
                field={s.key}
                header={`${s.label}${s.unit ? ` (${s.unit})` : ''}`}
                body={(r: Record<string, number>) => (
                  <span className="tabular-nums font-semibold">{r[s.key]}</span>
                )}
              />
            ))}
          </DataTable>
        </div>
      ) : (
        <div className="relative w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[360px] h-auto select-none"
            role="img"
            aria-label={ariaLabel}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padT + plotH * (1 - ratio);
              const val = Math.round(maxVal * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke="var(--secondary-colors-gray-200)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="var(--secondary-colors-gray-600)"
                    className="tabular-nums"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {threshold && (
              <g>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={yPos(threshold.value)}
                  y2={yPos(threshold.value)}
                  stroke="var(--utilities-error)"
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                />
                <text
                  x={width - padR}
                  y={Math.max(12, yPos(threshold.value) - 5)}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="600"
                  fill="var(--utilities-error)"
                >
                  {threshold.label}
                </text>
              </g>
            )}

            {visibleSeries.map((s) => {
              const pts = s.values.map((v, i) => `${xPos(i)},${yPos(v)}`).join(' ');
              return (
                <g key={s.key}>
                  <polyline
                    fill="none"
                    stroke={TONE_VAR[s.tone]}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pts}
                  />
                  {s.values.map((v, i) => (
                    <circle
                      key={`${s.key}-${i}`}
                      cx={xPos(i)}
                      cy={yPos(v)}
                      r={activeIdx === i ? 6 : 4}
                      fill="var(--card)"
                      stroke={TONE_VAR[s.tone]}
                      strokeWidth="2.5"
                      tabIndex={0}
                      role="button"
                      aria-label={`${labels[i]} - ${s.label}: ${v}${s.unit ? ` ${s.unit}` : ''}`}
                      onMouseEnter={() => setActiveIdx(i)}
                      onMouseLeave={() => setActiveIdx(null)}
                      onFocus={() => setActiveIdx(i)}
                      onBlur={() => setActiveIdx(null)}
                      className="cursor-pointer outline-none"
                    />
                  ))}
                </g>
              );
            })}

            {labels.map((lbl, i) => (
              <text
                key={lbl}
                x={xPos(i)}
                y={height - 10}
                textAnchor="middle"
                fontSize="11"
                fill="var(--secondary-colors-gray-700)"
              >
                {lbl}
              </text>
            ))}
          </svg>

          {activeIdx !== null && (
            <div
              role="status"
              aria-live="polite"
              className="mt-2 p-2.5 rounded-lg bg-accent-ivory border border-border text-xs flex flex-wrap items-center gap-3"
            >
              <span className="font-bold text-foreground">{labels[activeIdx]}:</span>
              {visibleSeries.map((s) => (
                <span key={s.key} className="inline-flex items-center gap-1.5 tabular-nums">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: TONE_VAR[s.tone] }}
                    aria-hidden="true"
                  />
                  <span>{s.label}:</span>
                  <strong>
                    {s.values[activeIdx] ?? 0}
                    {s.unit ? ` ${s.unit}` : ''}
                  </strong>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

/* ============================================================================
   2. Gráfico de Barras Agrupadas / Comparativas
   ============================================================================ */

export interface BarSeriesInput {
  key: string;
  label: string;
  tone: ChartTone;
  values: number[];
  unit?: string;
}

export interface InteractiveBarChartProps {
  title: string;
  subtitle?: string;
  labels: string[];
  series: BarSeriesInput[];
  loading?: boolean;
  ariaLabel: string;
  height?: number;
}

export function InteractiveBarChart({
  title,
  subtitle,
  labels,
  series,
  loading = false,
  ariaLabel,
  height = 240
}: InteractiveBarChartProps) {
  const [hiddenKeys, setHiddenKeys] = useState<Record<string, boolean>>({});
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [showTable, setShowTable] = useState<boolean>(false);

  const visibleSeries = useMemo(
    () => series.filter((s) => !hiddenKeys[s.key]),
    [series, hiddenKeys]
  );

  const maxVal = useMemo(() => {
    const vals = visibleSeries.flatMap((s) => s.values);
    return Math.ceil(Math.max(1, ...vals) * 1.15);
  }, [visibleSeries]);

  if (loading) {
    return (
      <Card className="border border-border shadow-sm">
        <Skeleton width="40%" height="1.25rem" className="mb-4" />
        <Skeleton width="100%" height="14rem" borderRadius="12px" />
      </Card>
    );
  }

  if (labels.length === 0 || series.length === 0) {
    return (
      <Card title={title} subTitle={subtitle} className="border border-border shadow-sm">
        <EmptyState variant="no-results" title="Sin datos comparativos" description="Ajusta el ámbito o el rango temporal para visualizar barras." />
      </Card>
    );
  }

  const width = 640;
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const groupW = plotW / labels.length;
  const barW = Math.max(10, Math.min(34, (groupW * 0.7) / Math.max(1, visibleSeries.length)));

  return (
    <Card className="border border-border shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-foreground">{title}</h3>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        <Button
          type="button"
          text
          size="small"
          label={showTable ? 'Ver gráfico' : 'Ver tabla'}
          icon={<Table2 className="w-4 h-4 mr-1.5" aria-hidden="true" />}
          onClick={() => setShowTable((v) => !v)}
          className="min-h-[44px] self-start"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3" role="group" aria-label="Series de barras">
        {series.map((s) => {
          const active = !hiddenKeys[s.key];
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={active}
              onClick={() => setHiddenKeys((p) => ({ ...p, [s.key]: !p[s.key] }))}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition min-h-[36px] ${
                active
                  ? 'bg-card border-border text-foreground shadow-sm'
                  : 'bg-muted border-border text-muted-foreground opacity-60 line-through'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: TONE_VAR[s.tone] }}
                aria-hidden="true"
              />
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {showTable ? (
        <div className="overflow-x-auto">
          <DataTable
            value={labels.map((lbl, idx) => {
              const row: Record<string, string | number> = { categoria: lbl };
              series.forEach((s) => {
                row[s.key] = s.values[idx] ?? 0;
              });
              return row;
            })}
            size="small"
            stripedRows
          >
            <Column field="categoria" header="Categoría" />
            {series.map((s) => (
              <Column
                key={s.key}
                field={s.key}
                header={`${s.label}${s.unit ? ` (${s.unit})` : ''}`}
                body={(r: Record<string, number>) => <span className="tabular-nums font-semibold">{r[s.key]}</span>}
              />
            ))}
          </DataTable>
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[360px] h-auto select-none"
            role="img"
            aria-label={ariaLabel}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((r) => {
              const y = padT + plotH * (1 - r);
              return (
                <g key={r}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke="var(--secondary-colors-gray-200)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="var(--secondary-colors-gray-600)"
                    className="tabular-nums"
                  >
                    {Math.round(maxVal * r)}
                  </text>
                </g>
              );
            })}

            {labels.map((lbl, gIdx) => {
              const groupCenter = padL + gIdx * groupW + groupW / 2;
              const totalBarsWidth = visibleSeries.length * barW + (visibleSeries.length - 1) * 4;
              const startX = groupCenter - totalBarsWidth / 2;
              return (
                <g key={lbl}>
                  {visibleSeries.map((s, sIdx) => {
                    const val = s.values[gIdx] ?? 0;
                    const barH = (val / maxVal) * plotH;
                    const x = startX + sIdx * (barW + 4);
                    const y = padT + plotH - barH;
                    return (
                      <rect
                        key={s.key}
                        x={x}
                        y={y}
                        width={barW}
                        height={Math.max(2, barH)}
                        rx={4}
                        fill={TONE_VAR[s.tone]}
                        opacity={activeIdx === null || activeIdx === gIdx ? 1 : 0.45}
                        tabIndex={0}
                        role="button"
                        aria-label={`${lbl} - ${s.label}: ${val}${s.unit ? ` ${s.unit}` : ''}`}
                        onMouseEnter={() => setActiveIdx(gIdx)}
                        onMouseLeave={() => setActiveIdx(null)}
                        onFocus={() => setActiveIdx(gIdx)}
                        onBlur={() => setActiveIdx(null)}
                        className="cursor-pointer outline-none"
                      />
                    );
                  })}
                  <text
                    x={groupCenter}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="11"
                    fill="var(--secondary-colors-gray-700)"
                  >
                    {lbl}
                  </text>
                </g>
              );
            })}
          </svg>

          {activeIdx !== null && (
            <div
              role="status"
              aria-live="polite"
              className="mt-2 p-2.5 rounded-lg bg-accent-ivory border border-border text-xs flex flex-wrap items-center gap-3"
            >
              <span className="font-bold text-foreground">{labels[activeIdx]}:</span>
              {visibleSeries.map((s) => (
                <span key={s.key} className="inline-flex items-center gap-1.5 tabular-nums">
                  <span
                    className="w-2 h-2 rounded-sm"
                    style={{ backgroundColor: TONE_VAR[s.tone] }}
                    aria-hidden="true"
                  />
                  <span>{s.label}:</span>
                  <strong>
                    {s.values[activeIdx] ?? 0}
                    {s.unit ? ` ${s.unit}` : ''}
                  </strong>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

/* ============================================================================
   3. Gráfico Donut Interactivo (máx. 5 segmentos + leyenda conmutativa)
   ============================================================================ */

export interface DonutSegmentInput {
  label: string;
  value: number;
  tone: ChartTone;
}

export interface InteractiveDonutChartProps {
  title: string;
  subtitle?: string;
  segments: DonutSegmentInput[];
  unit?: string;
  loading?: boolean;
  ariaLabel: string;
}

export function InteractiveDonutChart({
  title,
  subtitle,
  segments,
  unit = '',
  loading = false,
  ariaLabel
}: InteractiveDonutChartProps) {
  const [hiddenLabels, setHiddenLabels] = useState<Record<string, boolean>>({});
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  // Regla estricta: máximo 5 segmentos
  const normalizedSegments = useMemo(() => {
    const positive = segments.filter((s) => s.value > 0);
    if (positive.length <= 5) return positive;
    const sorted = [...positive].sort((a, b) => b.value - a.value);
    const top4 = sorted.slice(0, 4);
    const othersSum = sorted.slice(4).reduce((acc, s) => acc + s.value, 0);
    return [...top4, { label: 'Otros', value: othersSum, tone: 'info' as ChartTone }];
  }, [segments]);

  const visibleSegments = useMemo(
    () => normalizedSegments.filter((s) => !hiddenLabels[s.label]),
    [normalizedSegments, hiddenLabels]
  );

  const total = useMemo(
    () => visibleSegments.reduce((acc, s) => acc + s.value, 0),
    [visibleSegments]
  );

  if (loading) {
    return (
      <Card className="border border-border shadow-sm">
        <Skeleton width="55%" height="1.25rem" className="mb-4" />
        <div className="flex items-center justify-center py-4">
          <Skeleton shape="circle" size="10rem" />
        </div>
      </Card>
    );
  }

  if (normalizedSegments.length === 0) {
    return (
      <Card title={title} subTitle={subtitle} className="border border-border shadow-sm">
        <EmptyState variant="no-results" title="Sin distribución" description="No existen segmentos con valores positivos." />
      </Card>
    );
  }

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let offsetAccum = 0;

  return (
    <Card className="border border-border shadow-sm h-full">
      <div className="mb-3">
        <h3 className="text-base font-bold text-foreground">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-40 h-40 shrink-0">
          <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90" role="img" aria-label={ariaLabel}>
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="var(--secondary-colors-gray-200)"
              strokeWidth="22"
            />
            {visibleSegments.map((seg) => {
              const frac = total > 0 ? seg.value / total : 0;
              const dash = frac * circumference;
              const currentOffset = offsetAccum;
              offsetAccum += dash;
              const isHighlighted = hoveredLabel === seg.label;
              return (
                <circle
                  key={seg.label}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={TONE_VAR[seg.tone]}
                  strokeWidth={isHighlighted ? 26 : 22}
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-currentOffset}
                  tabIndex={0}
                  role="button"
                  aria-label={`${seg.label}: ${seg.value}${unit ? ` ${unit}` : ''} (${Math.round(frac * 100)}%)`}
                  onMouseEnter={() => setHoveredLabel(seg.label)}
                  onMouseLeave={() => setHoveredLabel(null)}
                  onFocus={() => setHoveredLabel(seg.label)}
                  onBlur={() => setHoveredLabel(null)}
                  className="cursor-pointer transition-all duration-150 outline-none"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
            <span className="text-lg font-extrabold text-foreground tabular-nums">
              {total.toLocaleString('es-PE')}
            </span>
            <span className="text-xs text-muted-foreground">{unit || 'Total'}</span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2" role="group" aria-label="Leyenda conmutativa">
          {normalizedSegments.map((seg) => {
            const active = !hiddenLabels[seg.label];
            const pct = total > 0 && active ? Math.round((seg.value / total) * 100) : 0;
            return (
              <button
                key={seg.label}
                type="button"
                aria-pressed={active}
                onClick={() => setHiddenLabels((p) => ({ ...p, [seg.label]: !p[seg.label] }))}
                onMouseEnter={() => setHoveredLabel(seg.label)}
                onMouseLeave={() => setHoveredLabel(null)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs transition min-h-[36px] ${
                  active
                    ? 'bg-card border-border text-foreground hover:bg-muted/60'
                    : 'bg-muted border-border text-muted-foreground opacity-60 line-through'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: TONE_VAR[seg.tone] }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium">{seg.label}</span>
                </span>
                <span className="tabular-nums font-bold shrink-0">
                  {seg.value.toLocaleString('es-PE')} {unit} ({pct}%)
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {hoveredLabel && (
        <div role="status" aria-live="polite" className="mt-3 text-xs text-muted-foreground flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-brand-primary" aria-hidden="true" />
          <span>
            Segmento activo: <strong className="text-foreground">{hoveredLabel}</strong>
          </span>
        </div>
      )}
    </Card>
  );
}

/* ============================================================================
   4. Matriz de Riesgo 5x5 Interactiva
   ============================================================================ */

export interface RiskMatrixItem {
  id: string;
  probabilidad: number;
  impacto: number;
  nivelRiesgo: 'ALTO' | 'MEDIO' | 'BAJO';
}

export interface InteractiveRiskMatrixChartProps {
  items: RiskMatrixItem[];
  selectedCell: { prob: number; imp: number } | null;
  onSelectCell: (cell: { prob: number; imp: number } | null) => void;
}

export function InteractiveRiskMatrixChart({
  items,
  selectedCell,
  onSelectCell
}: InteractiveRiskMatrixChartProps) {
  const levels = [5, 4, 3, 2, 1];

  const getCellLevel = (p: number, i: number): 'ALTO' | 'MEDIO' | 'BAJO' => {
    const score = p * i;
    if (score >= 15) return 'ALTO';
    if (score >= 8) return 'MEDIO';
    return 'BAJO';
  };

  return (
    <Card className="border border-border shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-bold text-foreground">Matriz de Riesgo e Impacto Operativo (5×5)</h3>
          <p className="text-xs text-muted-foreground">
            Selecciona una celda para filtrar activos evaluados por probabilidad × impacto.
          </p>
        </div>
        {selectedCell && (
          <Button
            type="button"
            outlined
            size="small"
            label="Limpiar celda"
            onClick={() => onSelectCell(null)}
            className="min-h-[44px]"
          />
        )}
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[360px]">
          <div className="grid grid-cols-6 gap-2 text-xs font-semibold text-center mb-2 text-muted-foreground">
            <div className="text-left">Prob \ Imp</div>
            {[1, 2, 3, 4, 5].map((imp) => (
              <div key={imp} className="tabular-nums">
                Impacto {imp}
              </div>
            ))}
          </div>
          <div className="space-y-2">
            {levels.map((prob) => (
              <div key={prob} className="grid grid-cols-6 gap-2 items-center">
                <div className="text-xs font-semibold text-muted-foreground tabular-nums">Prob. {prob}</div>
                {[1, 2, 3, 4, 5].map((imp) => {
                  const count = items.filter((it) => it.probabilidad === prob && it.impacto === imp).length;
                  const level = getCellLevel(prob, imp);
                  const isSelected = selectedCell?.prob === prob && selectedCell?.imp === imp;
                  const toneBg =
                    level === 'ALTO'
                      ? 'bg-destructive/15 border-destructive/40 text-utility-error'
                      : level === 'MEDIO'
                        ? 'bg-gold/15 border-gold/40 text-foreground'
                        : 'bg-muted border-border text-utility-success';

                  return (
                    <button
                      key={`${prob}-${imp}`}
                      type="button"
                      onClick={() => onSelectCell(isSelected ? null : { prob, imp })}
                      aria-pressed={isSelected}
                      aria-label={`Probabilidad ${prob}, Impacto ${imp}, Riesgo ${level}: ${count} activos`}
                      className={`min-h-[44px] rounded-lg border flex flex-col items-center justify-center p-1 transition tabular-nums ${toneBg} ${
                        isSelected ? 'ring-2 ring-brand-primary font-extrabold' : 'hover:opacity-90'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 text-xs font-bold">
                        {level === 'ALTO' ? (
                          <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        ) : level === 'MEDIO' ? (
                          <Info className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        )}
                        {count}
                      </span>
                      <span className="text-[10px] uppercase tracking-wide">{level}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Tag severity="danger" value="Alto (15–25)" icon={<AlertTriangle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />} />
        <Tag severity="warning" value="Medio (8–14)" icon={<Info className="w-3.5 h-3.5 mr-1" aria-hidden="true" />} />
        <Tag severity="success" value="Bajo (1–7)" icon={<CheckCircle2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />} />
      </div>
    </Card>
  );
}
