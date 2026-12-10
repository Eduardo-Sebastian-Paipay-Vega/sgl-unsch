'use client';

/**
 * CMP-007 — LoadingSkeleton & Feedback (RF-078, RF-081, RF-086).
 * Puerta de estados por pestaña: Loading (Skeleton 5 filas) · Error (ErrorPanel +
 * Reintentar + correlationId, y Toast sticky una sola vez por error) · Empty dual
 * (first-use / no-results) · Ideal.
 */
import React, { useEffect, useRef } from 'react';
import type { Toast } from 'primereact/toast';
import type { AsyncQuery } from '../ops-shared/hooks';
import { EmptyPanel, ErrorPanel, showErrorToast, TableSkeleton } from '../ops-shared/components';

/** Muestra un Toast sticky cada vez que la consulta entra en error (una vez por error). */
export function useQueryErrorToast(query: Pick<AsyncQuery<unknown>, 'status' | 'error'>, toast: React.RefObject<Toast | null>, summary: string): void {
  const last = useRef<unknown>(null);
  useEffect(() => {
    if (query.status === 'error' && query.error && query.error !== last.current) {
      last.current = query.error;
      showErrorToast(toast, query.error, summary);
    }
  }, [query.status, query.error, toast, summary]);
}

export function TabDataState<T>({
  query,
  isEmpty,
  isFiltered,
  firstUse,
  noResults,
  columns = 6,
  errorTitle,
  children
}: {
  query: AsyncQuery<T>;
  isEmpty: (data: T) => boolean;
  /** true si hay filtros activos (decide first-use vs no-results). */
  isFiltered: boolean;
  firstUse: { title: string; description?: React.ReactNode; action?: React.ReactNode };
  noResults: { title: string; description?: React.ReactNode; action?: React.ReactNode };
  columns?: number;
  errorTitle?: string;
  children: (data: T) => React.ReactNode;
}) {
  if (query.status === 'loading' && query.data === undefined) {
    return <TableSkeleton rows={5} columns={columns} label="Cargando registros" />;
  }
  if (query.status === 'error' && query.data === undefined) {
    return <ErrorPanel error={query.error} onRetry={query.reload} title={errorTitle} />;
  }
  const data = query.data as T;
  return (
    <div className="flex flex-col gap-3">
      {query.status === 'error' ? <ErrorPanel error={query.error} onRetry={query.reload} title="No se pudo actualizar; se muestran los últimos datos cargados" /> : null}
      {isEmpty(data) ? (
        isFiltered ? (
          <EmptyPanel variant="no-results" {...noResults} />
        ) : (
          <EmptyPanel variant="first-use" {...firstUse} />
        )
      ) : (
        children(data)
      )}
    </div>
  );
}
