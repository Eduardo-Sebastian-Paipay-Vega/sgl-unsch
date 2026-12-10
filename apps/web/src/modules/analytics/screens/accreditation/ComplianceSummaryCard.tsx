'use client';

import React from 'react';
import { Card } from 'primereact/card';
import { ProgressBar } from 'primereact/progressbar';
import { Badge } from 'primereact/badge';
import { Tag } from 'primereact/tag';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquareHeart
} from 'lucide-react';
import type {
  AccreditationStatusDTO,
  CompiledDossierRecordDTO
} from '@/modules/analytics/adapters/analytics.adapter';

export interface ComplianceSummaryCardProps {
  status: AccreditationStatusDTO;
}

function getComplianceMeta(pct: number): {
  label: string;
  severity: 'success' | 'warning' | 'danger';
  icon: React.ReactNode;
} {
  if (pct >= 90) {
    return {
      label: 'Cumplimiento Óptimo',
      severity: 'success',
      icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
    };
  }
  if (pct >= 70) {
    return {
      label: 'Cumplimiento Parcial',
      severity: 'warning',
      icon: <AlertTriangle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
    };
  }
  return {
    label: 'Brecha Crítica',
    severity: 'danger',
    icon: <Clock className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
  };
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('es-PE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function ComplianceSummaryCard({ status }: ComplianceSummaryCardProps) {
  const meta = getComplianceMeta(status.cumplimientoGlobalPct);
  const latestDossier = status.dossiersCompilados[0];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 xl:gap-6">
      <Card className="xl:col-span-8 border border-border shadow-sm">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Cumplimiento Normativo — {status.escuelaNombre}
              </h2>
              <p className="text-xs text-muted-foreground tabular-nums">
                Período {status.periodoAcademico} · Estándar {status.estandar}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                value={`${status.indicadoresCumplidos}/${status.indicadoresTotales} indicadores`}
                severity={meta.severity}
                className="tabular-nums"
              />
              <Tag
                severity={meta.severity}
                icon={meta.icon}
                value={`${status.cumplimientoGlobalPct}% · ${meta.label}`}
                className="text-xs font-semibold tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-foreground">
              <span>Avance global de evidencias verificadas</span>
              <span className="tabular-nums">{status.cumplimientoGlobalPct}%</span>
            </div>
            <ProgressBar
              value={status.cumplimientoGlobalPct}
              showValue={false}
              aria-label={`Porcentaje global de cumplimiento: ${status.cumplimientoGlobalPct}%`}
              className="h-3"
            />
          </div>

          {latestDossier && (
            <div className="p-3 rounded-lg bg-accent-ivory border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Lock className="w-4 h-4 text-brand-primary shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground">
                    Último hash de integridad SHA-256 (append-only)
                  </div>
                  <div className="text-xs font-mono text-muted-foreground truncate tabular-nums">
                    {latestDossier.hashIntegridad}
                  </div>
                </div>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                {formatDateTime(latestDossier.generadoEn)}
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-border space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Historial Inmutable de Dossiers Compilados
            </h3>
            <DataTable
              value={status.dossiersCompilados}
              size="small"
              stripedRows
              scrollable
              scrollHeight="200px"
              responsiveLayout="scroll"
              emptyMessage="Aún no se han compilado dossiers para esta escuela."
              className="text-xs"
            >
              <Column
                field="periodoAcademico"
                header="Período"
                body={(row: CompiledDossierRecordDTO) => (
                  <span className="font-semibold tabular-nums">{row.periodoAcademico}</span>
                )}
              />
              <Column
                field="estandar"
                header="Estándar"
                body={(row: CompiledDossierRecordDTO) => (
                  <Tag severity="info" value={row.estandar} className="text-xs" />
                )}
              />
              <Column
                field="porcentajeCumplimiento"
                header="Cumplimiento"
                body={(row: CompiledDossierRecordDTO) => (
                  <span className="font-semibold tabular-nums">
                    {row.porcentajeCumplimiento}%
                  </span>
                )}
              />
              <Column
                field="hashIntegridad"
                header="Hash SHA-256"
                body={(row: CompiledDossierRecordDTO) => (
                  <span className="font-mono tabular-nums">
                    {row.hashIntegridad.slice(0, 16)}…
                  </span>
                )}
              />
              <Column
                field="generadoEn"
                header="Fecha"
                body={(row: CompiledDossierRecordDTO) => (
                  <span className="tabular-nums">{formatDateTime(row.generadoEn)}</span>
                )}
              />
            </DataTable>
          </div>
        </div>
      </Card>

      <Card className="xl:col-span-4 border border-border shadow-sm">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquareHeart
                className="w-5 h-5 text-brand-primary shrink-0"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Encuestas Post-Práctica
                </h2>
                <p className="text-xs text-muted-foreground">
                  Indicador complementario
                </p>
              </div>
            </div>
            <Tag severity="info" value="Release 2" className="text-xs font-semibold shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-3">
            <div className="p-3 rounded-lg bg-accent-ivory border border-border">
              <div className="text-xs text-muted-foreground">Respuestas recolectadas</div>
              <div className="text-xl font-extrabold text-foreground tabular-nums mt-0.5">
                {status.encuestasPostPracticaR2.totalRespuestas.toLocaleString('es-PE')}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-accent-ivory border border-border">
              <div className="text-xs text-muted-foreground">Satisfacción promedio</div>
              <div className="text-xl font-extrabold text-foreground tabular-nums mt-0.5">
                {status.encuestasPostPracticaR2.satisfaccionPromedio.toFixed(1)} / 5.0
              </div>
            </div>

            <div className="p-3 rounded-lg bg-accent-ivory border border-border">
              <div className="text-xs text-muted-foreground">Disponibilidad percibida</div>
              <div className="text-xl font-extrabold text-foreground tabular-nums mt-0.5">
                {status.encuestasPostPracticaR2.tasaDisponibilidadPercibidaPct.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
