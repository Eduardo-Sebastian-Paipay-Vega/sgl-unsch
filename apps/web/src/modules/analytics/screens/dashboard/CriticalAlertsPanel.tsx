'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Card } from 'primereact/card';
import { Messages } from 'primereact/messages';
import { Tag } from 'primereact/tag';
import { Skeleton } from 'primereact/skeleton';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Info,
  Radio,
  WifiOff
} from 'lucide-react';
import type {
  CriticalAlertDTO,
  ExecutiveDashboardDTO
} from '@/modules/analytics/adapters/analytics.adapter';
import { fallbackLabel } from '@/shared/lib/status-fallback';

export interface CriticalAlertsPanelProps {
  alerts: CriticalAlertDTO[];
  wsStatus?: ExecutiveDashboardDTO['wsStatus'];
  loading?: boolean;
}

const SEVERITY_MAP: Record<
  CriticalAlertDTO['severidad'],
  {
    label: string;
    tagSeverity: 'danger' | 'warning' | 'info';
    icon: React.ReactNode;
    borderClass: string;
  }
> = {
  error: {
    label: 'Crítica',
    tagSeverity: 'danger',
    icon: <AlertOctagon className="w-4 h-4 text-utility-error shrink-0" aria-hidden="true" />,
    borderClass: 'border-l-4 border-l-utility-error'
  },
  warn: {
    label: 'Preventiva',
    tagSeverity: 'warning',
    icon: <AlertTriangle className="w-4 h-4 text-utility-warning shrink-0" aria-hidden="true" />,
    borderClass: 'border-l-4 border-l-utility-warning'
  },
  info: {
    label: 'Informativa',
    tagSeverity: 'info',
    icon: <Info className="w-4 h-4 text-utility-info shrink-0" aria-hidden="true" />,
    borderClass: 'border-l-4 border-l-utility-info'
  }
};

export function CriticalAlertsPanel({
  alerts,
  wsStatus = 'DEGRADED_MVP_POLLING',
  loading = false
}: CriticalAlertsPanelProps) {
  const messagesRef = useRef<Messages>(null);

  useEffect(() => {
    const refCurrent = messagesRef.current;
    if (!refCurrent) return;
    refCurrent.clear();
    if (!loading && alerts.length > 0) {
      const topAlert = alerts[0];
      refCurrent.show({
        severity: topAlert.severidad,
        summary: topAlert.titulo,
        detail: topAlert.detalle,
        sticky: true,
        closable: false
      });
    }
  }, [alerts, loading]);

  if (loading) {
    return (
      <Card className="border border-border shadow-sm h-full">
        <div className="space-y-3">
          <Skeleton width="60%" height="1.25rem" />
          <Skeleton width="100%" height="3.5rem" />
          <Skeleton width="100%" height="5rem" />
          <Skeleton width="100%" height="5rem" />
        </div>
      </Card>
    );
  }

  const isRealtime = wsStatus === 'CONNECTED_R2';

  return (
    <Card className="border border-border shadow-sm h-full">
      <div className="space-y-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">
              Alertas Críticas y Estado
            </h2>
            <Tag
              severity={isRealtime ? 'success' : 'warning'}
              icon={
                isRealtime ? (
                  <Radio className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                )
              }
              value={isRealtime ? 'WS Tiempo Real' : 'Polling / Manual'}
              className="text-xs font-semibold"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {isRealtime
              ? 'Canal WebSocket activo para telemetría y alertas de laboratorio.'
              : 'Actualización periódica por polling y recarga manual.'}
          </p>
        </div>

        <div aria-live="polite" aria-atomic="true">
          <Messages ref={messagesRef} className="w-full" />
        </div>

        {alerts.length === 0 ? (
          <div className="p-4 rounded-lg border border-border bg-accent-ivory text-sm text-muted-foreground">
            No existen alertas activas para el ámbito seleccionado.
          </div>
        ) : (
          <ul className="space-y-3" aria-label="Listado de alertas críticas">
            {alerts.map((alert) => {
              const cfg = SEVERITY_MAP[alert.severidad] ?? { ...SEVERITY_MAP.info, label: fallbackLabel(alert.severidad) };
              return (
                <li
                  key={alert.id}
                  className={`p-3 rounded-lg border border-border bg-card space-y-2 ${cfg.borderClass}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      {cfg.icon}
                      <span className="text-sm font-semibold text-foreground leading-snug">
                        {alert.titulo}
                      </span>
                    </div>
                    <Tag
                      severity={cfg.tagSeverity}
                      value={cfg.label}
                      className="text-xs font-semibold shrink-0"
                    />
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {alert.detalle}
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {alert.ocurridoEn}
                    </span>
                    <Link
                      href={alert.enlaceRuta}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline min-h-[44px] px-2"
                      aria-label={`Ir a ${alert.titulo}`}
                    >
                      <span>Revisar</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
