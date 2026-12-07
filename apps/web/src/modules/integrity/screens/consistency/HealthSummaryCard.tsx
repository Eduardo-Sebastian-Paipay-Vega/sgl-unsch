'use client';

import React from 'react';
import { Card } from 'primereact/card';
import { ProgressBar } from 'primereact/progressbar';
import { Badge } from 'primereact/badge';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  Link2,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import type { ConsistencyReportDTO } from '@/modules/integrity/adapters/integrity-audit.adapter';

export interface HealthSummaryCardProps {
  report: ConsistencyReportDTO;
  isVerifyingChain: boolean;
  onVerifyChain: () => void;
}

/**
 * CMP-002 — HealthSummaryCard (SCR-032 /auditoria/consistencia, RF-052).
 * Presenta el porcentaje global de coherencia, el desglose de severidades
 * (ALTA | MEDIA | BAJA) con icono + texto + Badge/Tag (nunca solo color)
 * y el verificador de integridad de cadena SHA-256.
 */
export function HealthSummaryCard({
  report,
  isVerifyingChain,
  onVerifyChain
}: HealthSummaryCardProps) {
  const { porcentajeCoherencia, reglasEvaluadas, conteoPorSeveridad, chainIntegrity } =
    report;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <Card className="xl:col-span-7 border border-border shadow-sm">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-base font-bold text-foreground">
                Índice Global de Coherencia
              </h2>
              <p className="text-xs text-muted-foreground tabular-nums">
                {reglasEvaluadas} reglas e invariantes evaluadas
              </p>
            </div>
            <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
              {porcentajeCoherencia.toFixed(1)}%
            </span>
          </div>

          <ProgressBar
            value={porcentajeCoherencia}
            showValue={false}
            aria-label={`Coherencia global del sistema: ${porcentajeCoherencia.toFixed(1)}%`}
            className="h-3"
          />

          <div
            className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1"
            aria-label="Conteo de inconsistencias por severidad"
          >
            <div className="flex items-center justify-between rounded-lg border border-border bg-rose-500/10 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-utility-error" aria-hidden="true" />
                <span className="text-xs font-semibold text-foreground">ALTA</span>
              </div>
              <Badge
                value={conteoPorSeveridad.ALTA}
                severity="danger"
                className="font-mono tabular-nums"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-amber-500/10 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-utility-warning" aria-hidden="true" />
                <span className="text-xs font-semibold text-foreground">MEDIA</span>
              </div>
              <Badge
                value={conteoPorSeveridad.MEDIA}
                severity="warning"
                className="font-mono tabular-nums"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/60 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-utility-info" aria-hidden="true" />
                <span className="text-xs font-semibold text-foreground">BAJA</span>
              </div>
              <Badge
                value={conteoPorSeveridad.BAJA}
                severity="info"
                className="font-mono tabular-nums"
              />
            </div>
          </div>
        </div>
      </Card>

      <Card className="xl:col-span-5 border border-border shadow-sm">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-base font-bold text-foreground flex items-center gap-2">
                {chainIntegrity.integra ? (
                  <ShieldCheck
                    className="w-5 h-5 text-utility-success"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldAlert
                    className="w-5 h-5 text-utility-error"
                    aria-hidden="true"
                  />
                )}
                Integridad de Cadena SHA-256
              </h2>
              <Tag
                severity={chainIntegrity.integra ? 'success' : 'danger'}
                value={chainIntegrity.integra ? 'Cadena Íntegra' : 'Ruptura Detectada'}
              />
            </div>

            <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1.5 font-mono text-xs tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Bloques verificados</span>
                <span className="font-semibold text-foreground">
                  {chainIntegrity.bloquesVerificados}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Hash cabeza</span>
                <span className="break-all text-foreground">
                  {chainIntegrity.hashCabeza}
                </span>
              </div>
            </div>
          </div>

          <Button
            type="button"
            severity="secondary"
            outlined
            label={isVerifyingChain ? 'Verificando cadena...' : 'Verificar Cadena SHA-256'}
            icon={<Link2 className="w-4 h-4 mr-1.5" aria-hidden="true" />}
            loading={isVerifyingChain}
            disabled={isVerifyingChain}
            aria-busy={isVerifyingChain}
            onClick={onVerifyChain}
            className="w-full min-h-[44px]"
          />
        </div>
      </Card>
    </div>
  );
}
