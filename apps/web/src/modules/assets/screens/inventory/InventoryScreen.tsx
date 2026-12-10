'use client';

/**
 * SCR-007 · `/activos` · Inventario General de Activos TI e Instrumental
 * RF-016, RF-017 · CU-ACT-16, CU-ACT-17 · CMP-001..CMP-005
 *
 * Orquesta la pantalla en Vista Fija: cabecera (CMP-001), filtros (CMP-002) y
 * paginador siempre visibles; solo el cuerpo de filas del DataTable (CMP-003) hace
 * scroll. Estado de consulta (filtros + página + orden) sincronizado con la URL.
 * Datos SOLO vía `assetsAdapter` con AbortController (respuestas obsoletas descartadas).
 *
 * Estados: Ideal · Loading (Skeleton 10 filas) · Empty (no-results / first-use) ·
 * Error (Message + traceId + Reintentar; Toast sticky en exportación) · Overflow
 * (truncate + Tooltip, paginación de servidor 25/50/100).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Toast } from 'primereact/toast';
import { PageShell } from '@/shared/components/layout/PageShell';
import {
  assetsAdapter,
  type ActivoResumenDTO,
  type CategoriaDTO,
  type LaboratorioDTO,
  type OrdenActivos,
  type PaginaDTO,
  type SesionContextoDTO
} from '../../adapters/assets.adapter';
import { describeError } from '../../adapters/adapter-core';
import { downloadBlob } from '../../lib/files';
import { useDebouncedValue } from '../../lib/hooks';
import { puedeEditar } from '../../lib/asset-state';
import { AssetsTable, type RowAction } from './AssetsTable';
import { BulkActionBar } from './BulkActionBar';
import { InventoryEmpty, InventoryError, InventoryLiveRegion } from './InventoryFeedback';
import { InventoryFilterBar } from './InventoryFilterBar';
import { InventoryHeader } from './InventoryHeader';
import { readLastOpenedId, saveLastOpenedId, useIsMobile } from './inventory-hooks';
import {
  EMPTY_FILTERS,
  MAX_QUERY_LENGTH,
  exportFileName,
  hasActiveFilters,
  parseQuery,
  serializeQuery,
  toListParams,
  type InventoryFilters,
  type InventoryQuery
} from './inventory-query';

type LoadStatus = 'loading' | 'ready' | 'error';

interface ListState {
  status: LoadStatus;
  data: PaginaDTO<ActivoResumenDTO> | null;
  error: unknown;
}

export function InventoryScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isMobile = useIsMobile();
  const toast = useRef<Toast>(null);

  /* ---------------- Consulta (fuente de verdad) ↔ URL ---------------- */
  const [query, setQuery] = useState<InventoryQuery>(() =>
    parseQuery(new URLSearchParams(searchParams.toString()))
  );
  const [searchText, setSearchText] = useState(query.q);
  const debouncedSearch = useDebouncedValue(searchText, 300);

  useEffect(() => {
    const q = debouncedSearch.slice(0, MAX_QUERY_LENGTH);
    setQuery((prev) => (prev.q.trim() === q.trim() ? prev : { ...prev, q, page: 1 }));
  }, [debouncedSearch]);

  useEffect(() => {
    const current = new URLSearchParams(window.location.search);
    const next = serializeQuery(query, current);
    if (next === current.toString()) return;
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
  }, [query, pathname, router]);

  /* ---------------- Sesión y catálogos de filtros ---------------- */
  const [session, setSession] = useState<SesionContextoDTO | null>(null);
  const [laboratorios, setLaboratorios] = useState<LaboratorioDTO[]>([]);
  const [categorias, setCategorias] = useState<CategoriaDTO[]>([]);
  const [catalogsLoading, setCatalogsLoading] = useState(true);

  useEffect(() => {
    const ctrl = new AbortController();
    const opts = { signal: ctrl.signal };
    Promise.allSettled([
      assetsAdapter.obtenerSesion(opts),
      assetsAdapter.listarLaboratorios(opts),
      assetsAdapter.listarCategorias(opts)
    ]).then(([s, labs, cats]) => {
      if (ctrl.signal.aborted) return;
      if (s.status === 'fulfilled') setSession(s.value);
      if (labs.status === 'fulfilled') setLaboratorios(labs.value);
      if (cats.status === 'fulfilled') setCategorias(cats.value);
      setCatalogsLoading(false);
      const failed = [labs, cats].find((r): r is PromiseRejectedResult => r.status === 'rejected');
      if (failed) {
        const d = describeError(failed.reason);
        toast.current?.show({
          severity: 'warn',
          summary: `Catálogos de filtros no disponibles · ${d.summary}`,
          detail: `${d.detail}${d.traceId ? ` (traceId: ${d.traceId})` : ''} Recarga la página para reintentar.`,
          sticky: true
        });
      }
    });
    return () => ctrl.abort();
  }, []);

  const rol = session?.rol;
  const canEdit = puedeEditar(rol);
  /** ADMIN y RESPONSABLE_LAB crean e importan (mismo conjunto que edición, RF-016). */
  const canCreate = canEdit;

  /* ---------------- Listado paginado (servidor) ---------------- */
  const [list, setList] = useState<ListState>({ status: 'loading', data: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const listParams = useMemo(() => toListParams(query), [query]);

  useEffect(() => {
    const ctrl = new AbortController();
    setList((prev) => (prev.status === 'loading' ? prev : { ...prev, status: 'loading' }));
    assetsAdapter
      .listarActivos(listParams, { signal: ctrl.signal })
      .then((res) => {
        if (ctrl.signal.aborted) return;
        // Página fuera de rango (p. ej. URL antigua): saltar a la última página válida.
        if (res.items.length === 0 && res.total > 0 && listParams.page > 1) {
          const last = Math.max(1, Math.ceil(res.total / listParams.limit));
          setQuery((prev) => ({ ...prev, page: last }));
          return;
        }
        setList({ status: 'ready', data: res, error: null });
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        // Los filtros se conservan: el reintento repite exactamente la misma consulta.
        setList((prev) => ({ ...prev, status: 'error', error: err }));
      });
    return () => ctrl.abort();
  }, [listParams, reloadKey]);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  /* ---------------- Filtros, página y orden ---------------- */
  const changeFilters = useCallback((patch: Partial<InventoryFilters>) => {
    if ('q' in patch) setSearchText(patch.q ?? '');
    setQuery((prev) => ({ ...prev, ...patch, page: 1 }));
  }, []);

  const clearFilters = useCallback(() => {
    setSearchText('');
    setQuery((prev) => ({ ...prev, ...EMPTY_FILTERS, page: 1 }));
  }, []);

  const changePage = useCallback((page: number, rows: number) => {
    setQuery((prev) => (prev.rows !== rows ? { ...prev, rows, page: 1 } : { ...prev, page }));
  }, []);

  const changeSort = useCallback((sort: OrdenActivos) => {
    setQuery((prev) => ({ ...prev, sort, page: 1 }));
  }, []);

  /* ---------------- Selección y acciones ---------------- */
  const [selection, setSelection] = useState<ActivoResumenDTO[]>([]);
  const [lastOpenedId] = useState<string | null>(() =>
    typeof window === 'undefined' ? null : readLastOpenedId()
  );

  const onRowAction = useCallback(
    (action: RowAction, row: ActivoResumenDTO) => {
      saveLastOpenedId(row.id);
      const id = encodeURIComponent(row.id);
      if (action === 'editar') router.push(`/activos/${id}/editar`);
      else if (action === 'qr') router.push(`/activos/${id}?tab=qr`);
      else router.push(`/activos/${id}`);
    },
    [router]
  );

  /* ---------------- Exportación ---------------- */
  const [isExporting, setIsExporting] = useState(false);
  const exportingRef = useRef(false);

  const exportar = useCallback(
    async (ids?: string[]) => {
      if (exportingRef.current) return; // anti double-submit
      exportingRef.current = true;
      setIsExporting(true);
      try {
        const blob = await assetsAdapter.exportarActivos(listParams, ids);
        const name = exportFileName();
        downloadBlob(blob, name);
        toast.current?.show({
          severity: 'success',
          summary: 'Exportación lista',
          detail: ids?.length
            ? `Se descargó ${name} con ${ids.length} ${ids.length === 1 ? 'activo seleccionado' : 'activos seleccionados'}.`
            : `Se descargó ${name} con los filtros aplicados.`,
          life: 4500
        });
      } catch (err) {
        const d = describeError(err);
        toast.current?.show({
          severity: 'error',
          summary: `No se pudo exportar · ${d.summary}`,
          detail: `${d.detail}${d.traceId ? ` (traceId: ${d.traceId})` : ''}`,
          sticky: true
        });
      } finally {
        exportingRef.current = false;
        setIsExporting(false);
      }
    },
    [listParams]
  );

  /* ---------------- Derivados de estado ---------------- */
  const filtered = hasActiveFilters(query);
  const skeleton = list.status === 'loading' && list.data === null;
  const total = list.data?.total ?? 0;

  const liveMessage =
    list.status === 'error'
      ? 'Error al cargar el inventario de activos.'
      : list.status === 'loading'
        ? 'Cargando activos…'
        : total === 1
          ? '1 activo encontrado'
          : `${total.toLocaleString('es-PE')} activos encontrados`;

  return (
    <PageShell variant="viewport">
      <Toast ref={toast} position="top-right" />
      <InventoryLiveRegion message={liveMessage} />

      <div className="shrink-0">
        <InventoryHeader canCreate={canCreate} isExporting={isExporting} onExport={() => void exportar()} />
      </div>

      <div className="shrink-0">
        <InventoryFilterBar
          filters={query}
          searchText={searchText}
          onSearchTextChange={setSearchText}
          onChange={changeFilters}
          onClear={clearFilters}
          laboratorios={laboratorios}
          categorias={categorias}
          catalogsLoading={catalogsLoading}
          isMobile={isMobile}
        />
      </div>

      {selection.length > 0 && (
        <div className="shrink-0">
          <BulkActionBar
            count={selection.length}
            isExporting={isExporting}
            onExportSelected={() => void exportar(selection.map((r) => r.id))}
            onClearSelection={() => setSelection([])}
          />
        </div>
      )}

      <section
        aria-label="Listado de activos"
        className="h-[70dvh] min-h-[24rem] overflow-hidden rounded-brand border border-border bg-card md:h-auto md:min-h-0 md:flex-1"
      >
        {list.status === 'error' ? (
          <InventoryError error={list.error} onRetry={retry} />
        ) : (
          <AssetsTable
            items={list.data?.items ?? []}
            total={total}
            page={query.page}
            rows={query.rows}
            sort={query.sort}
            skeleton={skeleton}
            loading={list.status === 'loading'}
            canEdit={canEdit}
            selection={selection}
            onSelectionChange={setSelection}
            onPage={changePage}
            onSort={changeSort}
            onAction={onRowAction}
            lastOpenedId={lastOpenedId}
            emptyContent={<InventoryEmpty filtered={filtered} canCreate={canCreate} onClearFilters={clearFilters} />}
          />
        )}
      </section>
    </PageShell>
  );
}
