'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Toast } from 'primereact/toast';
import {
  analyticsAdapter,
  isAnalyticsAdapterError,
  obtenerSesionAnalytics
} from '@/modules/analytics/adapters/analytics.adapter';
import type {
  AnalyticsWorkspaceDTO,
  ScopeOptionDTO,
  TimeRangeFilter
} from '@/modules/analytics/adapters/analytics.adapter';
import type { SystemErrorCode } from '@/shared/system-states/types';
import { PageShell } from '@/shared/components/layout/PageShell';
import { AnalyticsHeaderFilterBar } from './AnalyticsHeaderFilterBar';
import type { AnalyticsTabKey } from './AnalyticsHeaderFilterBar';
import { TcoSummaryBento } from './TcoSummaryBento';
import { AnalyticsTabWorkspace } from './AnalyticsTabWorkspace';
import { CandidatesAndAnomaliesTable } from './CandidatesAndAnomaliesTable';
import { AnalyticsFeedback } from './AnalyticsFeedback';

const VALID_TABS: readonly AnalyticsTabKey[] = ['tco', 'riesgo', 'fallas', 'anomalias'];

function parseTabParam(raw: string | null): AnalyticsTabKey {
  if (raw && (VALID_TABS as readonly string[]).includes(raw)) {
    return raw as AnalyticsTabKey;
  }
  return 'tco';
}

function mapAdapterStatusToErrorCode(status: number): SystemErrorCode {
  if (status === 400 || status === 422) return 400;
  if (status === 401) return 401;
  if (status === 403) return 403;
  if (status === 404) return 404;
  if (status === 429) return 429;
  if (status === 502) return 502;
  if (status === 503) return 503;
  if (status === 504) return 504;
  return 500;
}

export function AnaliticaScreen() {
  const toastRef = useRef<Toast>(null);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const sesion = obtenerSesionAnalytics();

  const activeTab = parseTabParam(searchParams.get('tab'));

  const [scopes, setScopes] = useState<ScopeOptionDTO[]>([]);
  const [ambitoId, setAmbitoId] = useState<string>('all');
  const [rango, setRango] = useState<TimeRangeFilter>('MES');
  const [umbralPct, setUmbralPct] = useState<number>(50);
  const [selectedRiskCell, setSelectedRiskCell] = useState<{ prob: number; imp: number } | null>(null);

  const [workspace, setWorkspace] = useState<AnalyticsWorkspaceDTO | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<{
    code: SystemErrorCode;
    message: string;
    traceId?: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const loadScopes = async () => {
      try {
        const list = await analyticsAdapter.getScopeCatalog(sesion.rol);
        if (!active) return;
        setScopes(list);
        if (list.length > 0 && !list.some((s) => s.id === 'all')) {
          setAmbitoId(list[0].id);
        }
      } catch {
        // El error principal se reporta al cargar el workspace
      }
    };
    void loadScopes();
    return () => {
      active = false;
    };
  }, [sesion.rol]);

  const fetchOverview = useCallback(async () => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const data = await analyticsAdapter.getTcoOverview({
        ambitoId,
        rango,
        umbralCostoReemplazoPct: umbralPct
      });
      setWorkspace(data);
    } catch (err) {
      setWorkspace(null);
      if (isAnalyticsAdapterError(err)) {
        setErrorState({
          code: mapAdapterStatusToErrorCode(err.status),
          message: err.message,
          traceId: err.traceId
        });
        toastRef.current?.show({
          severity: 'error',
          summary: 'Error del motor analítico',
          detail: `${err.message} (Ref: ${err.traceId})`,
          sticky: true
        });
      } else {
        setErrorState({
          code: 500,
          message: 'No se pudo cargar el tablero analítico de TCO y riesgo.'
        });
        toastRef.current?.show({
          severity: 'error',
          summary: 'Error inesperado',
          detail: 'No se pudo cargar el tablero analítico.',
          sticky: true
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [ambitoId, rango, umbralPct]);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  const handleTabChange = (nextTab: AnalyticsTabKey) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', nextTab);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handlePrimaryAction = async () => {
    if (activeTab === 'riesgo') {
      setIsAnalyzing(true);
      try {
        const res = await analyticsAdapter.evaluateRiskImpact({ ambitoId, umbralPct });
        toastRef.current?.show({
          severity: 'success',
          summary: 'Evaluación de impacto completada',
          detail: `${res.evaluados} activos evaluados · ${res.criticos} críticos (Ref: ${res.traceId})`,
          life: 4500
        });
        await fetchOverview();
      } catch (err) {
        const msg = isAnalyticsAdapterError(err)
          ? `${err.message} (Ref: ${err.traceId})`
          : 'Error al evaluar el impacto de riesgo.';
        toastRef.current?.show({
          severity: 'error',
          summary: 'Error en evaluación',
          detail: msg,
          sticky: true
        });
      } finally {
        setIsAnalyzing(false);
      }
      return;
    }

    if (activeTab === 'anomalias') {
      setIsAnalyzing(true);
      try {
        const res = await analyticsAdapter.analyzeTelemetryAnomalies({ ambitoId, rango });
        toastRef.current?.show({
          severity: 'info',
          summary: 'Análisis de telemetría completado',
          detail: `${res.analizados} series analizadas · ${res.anomaliasDetectadas} anomalías (Ref: ${res.traceId})`,
          life: 4500
        });
        await fetchOverview();
      } catch (err) {
        const msg = isAnalyticsAdapterError(err)
          ? `${err.message} (Ref: ${err.traceId})`
          : 'Error al analizar anomalías de telemetría.';
        toastRef.current?.show({
          severity: 'error',
          summary: 'Error en telemetría',
          detail: msg,
          sticky: true
        });
      } finally {
        setIsAnalyzing(false);
      }
      return;
    }

    await fetchOverview();
  };

  const isEmptyData = Boolean(
    !isLoading &&
      !errorState &&
      workspace &&
      workspace.candidates.length === 0 &&
      workspace.recurringFailures.length === 0 &&
      workspace.anomalies.length === 0
  );

  return (
    <PageShell>
      <Toast ref={toastRef} position="top-right" />

      <AnalyticsHeaderFilterBar
        scopes={scopes}
        ambitoId={ambitoId}
        rango={rango}
        umbralPct={umbralPct}
        activeTab={activeTab}
        isLoading={isLoading}
        isAnalyzing={isAnalyzing}
        ambitoLabel={sesion.ambitoLabel}
        onScopeChange={setAmbitoId}
        onRangeChange={setRango}
        onThresholdChange={setUmbralPct}
        onPrimaryAction={handlePrimaryAction}
      />

      <TcoSummaryBento
        kpis={workspace?.kpis ?? null}
        umbralPct={umbralPct}
        loading={isLoading}
      />

      <AnalyticsFeedback
        isLoading={isLoading}
        isAnalyzing={isAnalyzing}
        isEmptyData={isEmptyData}
        errorState={errorState}
        onRetry={fetchOverview}
        onExpandScope={() => {
          setAmbitoId(scopes[0]?.id ?? 'all');
          setRango('SEMESTRE');
        }}
      />

      {!isLoading && !errorState && !isEmptyData && workspace && (
        <>
          <AnalyticsTabWorkspace
            activeTab={activeTab}
            workspace={workspace}
            selectedRiskCell={selectedRiskCell}
            loading={isLoading}
            onTabChange={handleTabChange}
            onSelectRiskCell={setSelectedRiskCell}
          />

          <CandidatesAndAnomaliesTable
            activeTab={activeTab}
            workspace={workspace}
            selectedRiskCell={selectedRiskCell}
          />
        </>
      )}
    </PageShell>
  );
}
