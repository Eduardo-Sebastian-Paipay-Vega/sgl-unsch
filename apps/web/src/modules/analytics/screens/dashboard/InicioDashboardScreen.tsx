'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import { Button } from 'primereact/button';
import { RefreshCw } from 'lucide-react';
import {
  analyticsAdapter,
  isAnalyticsAdapterError,
  obtenerSesionAnalytics
} from '@/modules/analytics/adapters/analytics.adapter';
import type {
  CanonicalRole,
  ExecutiveDashboardDTO,
  IncidentCanonicalState,
  ScopeOptionDTO,
  TimeRangeFilter
} from '@/modules/analytics/adapters/analytics.adapter';
import { EmptyState } from '@/shared/components/empty-state';
import { PageShell } from '@/shared/components/layout/PageShell';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';
import type { SystemErrorCode } from '@/shared/system-states/types';
import { AnalyticsChartCard } from '@/shared/components/analytics-chart-card';
import { DataTableCard, type DataTableRowItem } from '@/shared/components/data-table-card';
import { DistributionCard } from '@/shared/components/distribution-card';
import type { StatusBadgeVariant } from '@/shared/components/status-badge';
import { InicioHeaderScopeBar } from './InicioHeaderScopeBar';
import { BentoKpiGrid } from './BentoKpiGrid';

interface DashboardErrorState {
  code: SystemErrorCode;
  message: string;
  traceId: string;
}

const INCIDENT_STATE_BADGE: Record<
  IncidentCanonicalState,
  { label: string; variant: StatusBadgeVariant }
> = {
  REGISTRADA: { label: 'Pendiente', variant: 'neutral' },
  ASIGNADA: { label: 'Asignada', variant: 'info' },
  EN_DIAGNOSTICO: { label: 'En diagnóstico', variant: 'warning' },
  EN_ATENCION: { label: 'En proceso', variant: 'warning' },
  RESUELTA: { label: 'Resuelto', variant: 'success' },
  CERRADA: { label: 'Cerrada', variant: 'neutral' },
  CANCELADA: { label: 'Cancelada', variant: 'danger' }
};

export function InicioDashboardScreen() {
  const toastRef = useRef<Toast>(null);

  const [role, setRole] = useState<CanonicalRole>('ADMIN');
  const [userName, setUserName] = useState<string>('Administrador OTIC');
  const [scopeOptions, setScopeOptions] = useState<ScopeOptionDTO[]>([]);
  const [selectedScopeId, setSelectedScopeId] = useState<string>('all');
  const [selectedRange, setSelectedRange] = useState<TimeRangeFilter>('MES');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [dashboard, setDashboard] = useState<ExecutiveDashboardDTO | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<DashboardErrorState | null>(null);

  const loadDashboard = useCallback(
    async (scopeId: string, range: TimeRangeFilter, isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else if (!dashboard) {
        setIsInitialLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorState(null);

      try {
        const result = await analyticsAdapter.getExecutiveDashboard({
          ambitoId: scopeId,
          rango: range
        });
        setDashboard(result);
      } catch (err: unknown) {
        const mappedCode: SystemErrorCode = isAnalyticsAdapterError(err)
          ? err.status === 403
            ? 403
            : err.status === 0
              ? 502
              : 500
          : 500;
        const message = isAnalyticsAdapterError(err)
          ? err.message
          : 'No se pudo cargar el dashboard operativo.';
        const traceId = isAnalyticsAdapterError(err) ? err.traceId : 'trc-anl-unknown';

        setErrorState({ code: mappedCode, message, traceId });

        toastRef.current?.show({
          severity: 'error',
          summary: 'Error al consultar dashboard operativo',
          detail: (
            <div className="space-y-2">
              <p className="text-sm">{message}</p>
              <p className="text-xs font-mono tabular-nums">Trace ID: {traceId}</p>
              <Button
                type="button"
                size="small"
                label="Reintentar consulta"
                icon={<RefreshCw className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />}
                onClick={() => {
                  toastRef.current?.clear();
                  void loadDashboard(scopeId, range, true);
                }}
                className="min-h-[36px]"
              />
            </div>
          ),
          sticky: true
        });
      } finally {
        setIsInitialLoading(false);
        setIsRefreshing(false);
      }
    },
    [dashboard]
  );

  useEffect(() => {
    let active = true;
    const init = async () => {
      const session = obtenerSesionAnalytics('ADMIN');
      if (!active) return;
      setRole(session.rol);
      setUserName(session.nombre);

      try {
        const scopes = await analyticsAdapter.getScopeCatalog(session.rol);
        if (!active) return;
        setScopeOptions(scopes);
        const defaultScope = scopes[0]?.id ?? 'all';
        setSelectedScopeId(defaultScope);
        await loadDashboard(defaultScope, 'MES', false);
      } catch {
        if (!active) return;
        await loadDashboard('all', 'MES', false);
      }
    };
    void init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleScopeChange = (nextScopeId: string) => {
    setSelectedScopeId(nextScopeId);
    void loadDashboard(nextScopeId, selectedRange, false);
  };

  const handleRangeChange = (nextRange: TimeRangeFilter) => {
    setSelectedRange(nextRange);
    void loadDashboard(selectedScopeId, nextRange, false);
  };

  const handleRefresh = () => {
    void loadDashboard(selectedScopeId, selectedRange, true);
  };

  const handleWidenRange = () => {
    const nextRange: TimeRangeFilter = 'SEMESTRE';
    setSelectedRange(nextRange);
    void loadDashboard(selectedScopeId, nextRange, false);
  };

  const tableRows: DataTableRowItem[] = useMemo(() => {
    const list = dashboard?.incidenciasRecientes ?? [];
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? list.filter(
          (item) =>
            item.resumen.toLowerCase().includes(q) ||
            item.laboratorioNombre.toLowerCase().includes(q) ||
            item.codigoTicket.toLowerCase().includes(q) ||
            item.codigoActivo.toLowerCase().includes(q)
        )
      : list;

    return filtered.map((item) => {
      const badge = INCIDENT_STATE_BADGE[item.estado];
      const initials = item.laboratorioNombre
        .split(' ')
        .filter((w) => w.length > 2)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase();

      return {
        id: item.id,
        code: item.codigoTicket,
        title: item.resumen,
        subtitle: `${item.laboratorioNombre} · ${item.codigoActivo}`,
        avatarText: initials || 'LB',
        statusLabel: badge.label,
        statusVariant: badge.variant,
        timestamp: item.creadoEn,
        href: `/incidencias/${item.id}`
      };
    });
  }, [dashboard?.incidenciasRecientes, searchQuery]);

  const distributionSegments = useMemo(() => {
    const kpis = dashboard?.kpis;
    const total = kpis?.activosTotales ?? 0;
    const operativos = kpis?.activosOperativos ?? 0;
    const remainder = Math.max(0, total - operativos);
    const enFalla = Math.min(remainder, kpis?.incidenciasAbiertas ?? Math.floor(remainder * 0.35));
    const enMantenimiento = Math.max(0, remainder - enFalla);

    return [
      {
        id: 'operativos',
        label: 'Operativos',
        count: operativos,
        colorClass: 'bg-emerald-500 dark:bg-emerald-400',
        dotClass: 'bg-emerald-500 dark:bg-emerald-400'
      },
      {
        id: 'mantenimiento',
        label: 'En mantenimiento',
        count: enMantenimiento,
        colorClass: 'bg-amber-500 dark:bg-amber-400',
        dotClass: 'bg-amber-500 dark:bg-amber-400'
      },
      {
        id: 'falla',
        label: 'En falla / incidencia',
        count: enFalla,
        colorClass: 'bg-rose-500 dark:bg-rose-400',
        dotClass: 'bg-rose-500 dark:bg-rose-400'
      }
    ];
  }, [dashboard?.kpis]);

  const isEmptyData =
    !isInitialLoading &&
    !errorState &&
    dashboard !== null &&
    dashboard.tendencia.length === 0 &&
    dashboard.incidenciasRecientes.length === 0 &&
    dashboard.alertasCriticas.length === 0;

  const loading = isInitialLoading || isRefreshing;

  return (
    <PageShell>
      <Toast ref={toastRef} position="top-right" />

      <InicioHeaderScopeBar
        role={role}
        userName={userName}
        scopeOptions={scopeOptions}
        selectedScopeId={selectedScopeId}
        onScopeChange={handleScopeChange}
        selectedRange={selectedRange}
        onRangeChange={handleRangeChange}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        lastUpdatedIso={dashboard?.actualizadoEn}
        activeScopeLabel={dashboard?.ambitoNombre}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {errorState ? (
        <ErrorScreen
          code={errorState.code}
          description={errorState.message}
          traceId={errorState.traceId}
          onRetry={() => void loadDashboard(selectedScopeId, selectedRange, true)}
        />
      ) : isEmptyData ? (
        <div className="bg-card border border-border rounded-2xl p-6">
          <EmptyState
            variant="no-results"
            title="No hay incidencias ni alertas registradas para este ámbito y período"
            description="Prueba ampliando la ventana temporal o seleccionando un ámbito territorial más amplio."
            actionLabel="Ampliar rango a Semestre"
            onAction={handleWidenRange}
          />
        </div>
      ) : (
        <>
          <BentoKpiGrid kpis={dashboard?.kpis} loading={loading} />

          <AnalyticsChartCard
            title="Tendencia Operativa de Incidencias"
            subtitle={dashboard?.ambitoNombre}
            data={dashboard?.tendencia ?? []}
            loading={loading}
          />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
            <div className="xl:col-span-8">
              <DataTableCard
                title="Alertas Críticas y Estado"
                countBadge={
                  dashboard
                    ? `${dashboard.incidenciasRecientes.length} recientes`
                    : undefined
                }
                rows={tableRows}
                pageSize={5}
                loading={loading}
              />
            </div>

            <div className="xl:col-span-4">
              <DistributionCard
                title="Distribución del Parque"
                totalValue={
                  dashboard?.kpis
                    ? dashboard.kpis.activosTotales.toLocaleString('es-PE')
                    : '0'
                }
                totalUnit="activos"
                deltaBadge={
                  dashboard?.kpis
                    ? {
                        label: `${dashboard.kpis.activosOperativosDeltaPct >= 0 ? '+' : ''}${dashboard.kpis.activosOperativosDeltaPct}%`,
                        variant:
                          dashboard.kpis.activosOperativosDeltaPct >= 0
                            ? 'success'
                            : 'danger'
                      }
                    : undefined
                }
                segments={distributionSegments}
                actionLabel="Ver detalle"
                actionHref="/activos"
                loading={loading}
              />
            </div>
          </div>
        </>
      )}
    </PageShell>
  );
}
