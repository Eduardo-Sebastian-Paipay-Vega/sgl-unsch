'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import { PageShell } from '@/shared/components/layout/PageShell';
import {
  integrityAuditAdapter,
  isIntegrityAdapterError,
  obtenerSesionIntegridad,
  type CanonicalRole,
  type ConsistencyReportDTO
} from '@/modules/integrity/adapters/integrity-audit.adapter';
import { ConsistencyHeaderRunBar } from './ConsistencyHeaderRunBar';
import { HealthSummaryCard } from './HealthSummaryCard';
import {
  InconsistencyFilterBar,
  type ConsistencyFiltersState
} from './InconsistencyFilterBar';
import { InconsistenciesDataTable } from './InconsistenciesDataTable';
import {
  ConsistencyEmptyState,
  ConsistencyErrorFeedback,
  ConsistencySkeleton,
  DiagnosticProgressBanner
} from './RepairConfirmAndFeedback';

const INITIAL_FILTERS: ConsistencyFiltersState = {
  severidad: 'TODAS',
  modulo: 'TODOS',
  query: ''
};

function isSimulating403(): boolean {
  if (typeof window === 'undefined') return false;
  const raw = new URLSearchParams(window.location.search).get('simular') ?? '';
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .includes('403');
}

/**
 * SCR-032 (`/auditoria/consistencia`) — Auditoría Automatizada de Consistencia Operacional.
 * RF-052 · CU-AUD-52 · Acceso exclusivo ADMIN.
 */
export function AuditoriaConsistenciaScreen() {
  const toastRef = useRef<Toast>(null);

  const [role, setRole] = useState<CanonicalRole>('ADMIN');
  const [forbidden403, setForbidden403] = useState<boolean>(false);

  const [filters, setFilters] = useState<ConsistencyFiltersState>(INITIAL_FILTERS);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const [report, setReport] = useState<ConsistencyReportDTO | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isVerifyingChain, setIsVerifyingChain] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<{
    status: 403 | 500;
    message: string;
    traceId?: string;
  } | null>(null);
  /** RF-052 diferido a Release 2 (P04-6): estado controlado en lugar de un 500 genérico. */
  const [deferredMessage, setDeferredMessage] = useState<string | null>(null);

  useEffect(() => {
    const session = obtenerSesionIntegridad('ADMIN');
    setRole(session.rol);
    if (session.rol !== 'ADMIN' || isSimulating403()) {
      setForbidden403(true);
      setIsLoading(false);
    }
  }, []);

  const loadReport = useCallback(async () => {
    if (role !== 'ADMIN' || isSimulating403()) {
      setForbidden403(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorState(null);
    setDeferredMessage(null);
    try {
      const data = await integrityAuditAdapter.getConsistencyReport(
        {
          severidad: filters.severidad,
          modulo: filters.modulo,
          query: filters.query
        },
        role
      );
      setReport(data);
    } catch (err) {
      if (isIntegrityAdapterError(err) && err.code === 'FEATURE_DEFERRED') {
        setDeferredMessage(err.message);
      } else if (isIntegrityAdapterError(err)) {
        const statusCode: 403 | 500 = err.status === 403 ? 403 : 500;
        if (statusCode === 403) {
          setForbidden403(true);
        }
        setErrorState({
          status: statusCode,
          message: err.message,
          traceId: err.traceId
        });
        toastRef.current?.show({
          severity: 'error',
          summary: statusCode === 403 ? 'Acceso denegado (403)' : 'Error de diagnóstico',
          detail: `${err.message} (Ref: ${err.traceId})`,
          sticky: true
        });
      } else {
        setErrorState({
          status: 500,
          message: 'No se pudo cargar el reporte de consistencia operacional.'
        });
        toastRef.current?.show({
          severity: 'error',
          summary: 'Error inesperado',
          detail: 'Fallo al consultar el motor de consistencia.',
          sticky: true
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [filters, role]);

  useEffect(() => {
    if (!forbidden403) {
      void loadReport();
    }
  }, [forbidden403, loadReport]);

  const handleFiltersChange = useCallback((next: ConsistencyFiltersState) => {
    setPage(1);
    setFilters(next);
  }, []);

  const handleClearFilters = useCallback(() => {
    setPage(1);
    setFilters(INITIAL_FILTERS);
  }, []);

  const handlePageChange = useCallback((nextPage: number, nextSize: number) => {
    setPage(nextPage);
    setPageSize(nextSize);
  }, []);

  const handleRunDiagnostic = async () => {
    if (role !== 'ADMIN' || isSimulating403()) {
      setForbidden403(true);
      return;
    }

    setIsRunning(true);
    try {
      const summary = await integrityAuditAdapter.runConsistencyDiagnostic(role);
      await loadReport();
      toastRef.current?.show({
        severity: summary.detectadas === 0 ? 'success' : 'info',
        summary: 'Diagnóstico completado',
        detail: `${summary.reglasEvaluadas} reglas evaluadas · ${summary.detectadas} inconsistencias activas.`,
        life: 4500
      });
    } catch (err) {
      const detail = isIntegrityAdapterError(err)
        ? `${err.message} (Ref: ${err.traceId})`
        : 'Error al ejecutar el diagnóstico de reglas.';
      toastRef.current?.show({
        severity: 'error',
        summary: 'Fallo en diagnóstico',
        detail,
        sticky: true
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleVerifyChain = async () => {
    if (role !== 'ADMIN' || isSimulating403()) {
      setForbidden403(true);
      return;
    }

    setIsVerifyingChain(true);
    try {
      const chainResult = await integrityAuditAdapter.verifyAuditHashChain(role);
      setReport((prev) => (prev ? { ...prev, chainIntegrity: chainResult } : prev));
      toastRef.current?.show({
        severity: chainResult.integra ? 'success' : 'error',
        summary: chainResult.integra
          ? 'Cadena SHA-256 íntegra'
          : 'Ruptura en cadena SHA-256',
        detail: `${chainResult.bloquesVerificados} bloques verificados. ${chainResult.observacion}`,
        sticky: !chainResult.integra,
        life: chainResult.integra ? 4500 : undefined
      });
    } catch (err) {
      const detail = isIntegrityAdapterError(err)
        ? `${err.message} (Ref: ${err.traceId})`
        : 'No se pudo verificar la cadena SHA-256.';
      toastRef.current?.show({
        severity: 'error',
        summary: 'Error al verificar cadena',
        detail,
        sticky: true
      });
    } finally {
      setIsVerifyingChain(false);
    }
  };

  if (forbidden403 || role !== 'ADMIN') {
    return (
      <PageShell>
        <Toast ref={toastRef} />
        <ConsistencyErrorFeedback
          status={403}
          traceId={errorState?.traceId}
          message={errorState?.message}
        />
      </PageShell>
    );
  }

  const totalActiveIssues = report
    ? report.conteoPorSeveridad.ALTA +
      report.conteoPorSeveridad.MEDIA +
      report.conteoPorSeveridad.BAJA
    : 0;

  return (
    <PageShell>
      <Toast ref={toastRef} />

      <ConsistencyHeaderRunBar
        lastRunIso={report?.ultimaEjecucionEn}
        isRunning={isRunning}
        onRunDiagnostic={() => {
          void handleRunDiagnostic();
        }}
      />

      <DiagnosticProgressBanner visible={isRunning} />

      {deferredMessage ? (
        <Message severity="info" text={deferredMessage} className="w-full justify-start" />
      ) : errorState ? (
        <ConsistencyErrorFeedback
          status={errorState.status}
          message={errorState.message}
          traceId={errorState.traceId}
          onRetry={() => {
            void loadReport();
          }}
        />
      ) : isLoading || !report ? (
        <ConsistencySkeleton rows={6} />
      ) : (
        <>
          <HealthSummaryCard
            report={report}
            isVerifyingChain={isVerifyingChain}
            onVerifyChain={() => {
              void handleVerifyChain();
            }}
          />

          <InconsistencyFilterBar
            filters={filters}
            disabled={isRunning}
            onFiltersChange={handleFiltersChange}
            onClearFilters={handleClearFilters}
          />

          {totalActiveIssues === 0 ? (
            <ConsistencyEmptyState
              kind="zero-issues"
              onClearFilters={handleClearFilters}
            />
          ) : report.inconsistencias.length === 0 ? (
            <ConsistencyEmptyState
              kind="no-results"
              onClearFilters={handleClearFilters}
            />
          ) : (
            <InconsistenciesDataTable
              items={report.inconsistencias}
              page={page}
              pageSize={pageSize}
              onPageChange={handlePageChange}
            />
          )}
        </>
      )}

    </PageShell>
  );
}
