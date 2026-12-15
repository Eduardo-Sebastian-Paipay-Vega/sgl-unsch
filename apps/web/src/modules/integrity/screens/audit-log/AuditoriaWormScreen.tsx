'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import { PageShell } from '@/shared/components/layout/PageShell';
import {
  integrityAuditAdapter,
  isIntegrityAdapterError,
  obtenerSesionIntegridad,
  type AuditChainVerificationDTO,
  type AuditLogEntryDTO,
  type CanonicalRole
} from '@/modules/integrity/adapters/integrity-audit.adapter';
import { AuditHeaderIntegrityAction } from './AuditHeaderIntegrityAction';
import { AuditFilterToolbar, type AuditFiltersState } from './AuditFilterToolbar';
import { WormAuditDataTable } from './WormAuditDataTable';
import { JsonDiffDrawerAndHashDialog } from './JsonDiffDrawerAndHashDialog';
import {
  AuditEmptyState,
  AuditErrorFeedback,
  AuditTableSkeleton
} from './AuditFeedback';

const INITIAL_FILTERS: AuditFiltersState = {
  entidad: 'TODAS',
  accion: 'TODAS',
  query: '',
  dateRange: null
};

function toIsoDateOnly(d: Date | null | undefined): string | undefined {
  if (!d || Number.isNaN(d.getTime())) return undefined;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isSimulating403(): boolean {
  if (typeof window === 'undefined') return false;
  const raw = new URLSearchParams(window.location.search).get('simular') ?? '';
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .includes('403');
}

/**
 * SCR-031 (`/auditoria`) — Visor de Pistas de Auditoría Inmutables (WORM).
 * RF-037 · CU-SEG-37 · Acceso exclusivo ADMIN.
 */
export function AuditoriaWormScreen() {
  const toastRef = useRef<Toast>(null);

  const [role, setRole] = useState<CanonicalRole>('ADMIN');
  const [forbidden403, setForbidden403] = useState<boolean>(false);

  const [filters, setFilters] = useState<AuditFiltersState>(INITIAL_FILTERS);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const [items, setItems] = useState<AuditLogEntryDTO[]>([]);
  const [observedActions, setObservedActions] = useState<string[]>([]);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorState, setErrorState] = useState<{
    status: 403 | 500;
    message: string;
    traceId?: string;
  } | null>(null);

  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntryDTO | null>(null);
  const [drawerVisible, setDrawerVisible] = useState<boolean>(false);

  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationResult, setVerificationResult] =
    useState<AuditChainVerificationDTO | null>(null);
  const [hashDialogVisible, setHashDialogVisible] = useState<boolean>(false);

  useEffect(() => {
    const session = obtenerSesionIntegridad('ADMIN');
    setRole(session.rol);
    if (session.rol !== 'ADMIN' || isSimulating403()) {
      setForbidden403(true);
      setIsLoading(false);
    }
  }, []);

  const loadAuditLogs = useCallback(async () => {
    if (role !== 'ADMIN' || isSimulating403()) {
      setForbidden403(true);
      setIsLoading(false);
      return;
    }

    const start = filters.dateRange?.[0] ?? null;
    const end = filters.dateRange?.[1] ?? null;
    const hasInvalidRange = Boolean((start && !end) || (start && end && start > end));
    if (hasInvalidRange) {
      return;
    }

    setIsLoading(true);
    setErrorState(null);

    try {
      const result = await integrityAuditAdapter.listAuditLogs(
        {
          entidad: filters.entidad,
          accion: filters.accion,
          query: filters.query,
          fechaInicio: toIsoDateOnly(start),
          fechaFin: toIsoDateOnly(end),
          page,
          pageSize
        },
        role
      );
      setItems(result.items);
      setObservedActions((prev) => {
        const next = new Set(prev);
        let changed = false;
        for (const item of result.items) {
          const code = item.accion.trim();
          if (code && !next.has(code)) {
            next.add(code);
            changed = true;
          }
        }
        return changed ? Array.from(next) : prev;
      });
      setTotalRecords(result.total);
    } catch (err) {
      if (isIntegrityAdapterError(err)) {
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
          summary: statusCode === 403 ? 'Acceso denegado (403)' : 'Error al consultar WORM',
          detail: `${err.message} (Ref: ${err.traceId})`,
          sticky: true
        });
      } else {
        setErrorState({
          status: 500,
          message: 'Error inesperado al consultar la bóveda de auditoría.'
        });
        toastRef.current?.show({
          severity: 'error',
          summary: 'Error inesperado',
          detail: 'No se pudo cargar la bitácora de auditoría.',
          sticky: true
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [filters, page, pageSize, role]);

  useEffect(() => {
    if (!forbidden403) {
      void loadAuditLogs();
    }
  }, [forbidden403, loadAuditLogs]);

  const handleFiltersChange = useCallback((next: AuditFiltersState) => {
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

  const handleInspectEntry = useCallback((entry: AuditLogEntryDTO) => {
    setSelectedEntry(entry);
    setDrawerVisible(true);
  }, []);

  const handleVerifyIntegrity = async () => {
    if (role !== 'ADMIN' || isSimulating403()) {
      setForbidden403(true);
      return;
    }

    setIsVerifying(true);
    try {
      const res = await integrityAuditAdapter.verifyAuditHashChain(role);
      setVerificationResult(res);
      setHashDialogVisible(true);
      toastRef.current?.show({
        severity: res.integra ? 'success' : 'error',
        summary: res.integra ? 'Integridad SHA-256 verificada' : 'Ruptura en cadena WORM',
        detail: res.observacion,
        sticky: !res.integra,
        life: res.integra ? 4500 : undefined
      });
    } catch (err) {
      const detail = isIntegrityAdapterError(err)
        ? `${err.message} (Ref: ${err.traceId})`
        : 'No se pudo completar la verificación criptográfica SHA-256.';
      toastRef.current?.show({
        severity: 'error',
        summary: 'Fallo en verificación SHA-256',
        detail,
        sticky: true
      });
    } finally {
      setIsVerifying(false);
    }
  };

  if (forbidden403 || role !== 'ADMIN') {
    return (
      <PageShell>
        <Toast ref={toastRef} />
        <AuditErrorFeedback
          status={403}
          traceId={errorState?.traceId}
          message={errorState?.message}
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <Toast ref={toastRef} />

      <AuditHeaderIntegrityAction
        isVerifying={isVerifying}
        onVerifyIntegrity={() => {
          void handleVerifyIntegrity();
        }}
      />

      <AuditFilterToolbar
        filters={filters}
        availableActions={observedActions}
        disabled={isLoading}
        onFiltersChange={handleFiltersChange}
        onClearFilters={handleClearFilters}
      />

      {errorState ? (
        <AuditErrorFeedback
          status={errorState.status}
          message={errorState.message}
          traceId={errorState.traceId}
          onRetry={() => {
            void loadAuditLogs();
          }}
        />
      ) : isLoading ? (
        <AuditTableSkeleton rows={10} />
      ) : items.length === 0 ? (
        <AuditEmptyState onClearFilters={handleClearFilters} />
      ) : (
        <WormAuditDataTable
          items={items}
          totalRecords={totalRecords}
          page={page}
          pageSize={pageSize}
          selectedId={selectedEntry?.id}
          onPageChange={handlePageChange}
          onInspectEntry={handleInspectEntry}
        />
      )}

      <JsonDiffDrawerAndHashDialog
        entry={selectedEntry}
        drawerVisible={drawerVisible}
        onCloseDrawer={() => setDrawerVisible(false)}
        verificationResult={verificationResult}
        hashDialogVisible={hashDialogVisible}
        onCloseHashDialog={() => setHashDialogVisible(false)}
      />
    </PageShell>
  );
}
