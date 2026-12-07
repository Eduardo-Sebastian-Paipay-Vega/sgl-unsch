'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Tag } from 'primereact/tag';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { ProgressBar } from 'primereact/progressbar';
import {
  AlertTriangle,
  ChevronUp,
  PackageCheck,
  PackagePlus,
  RotateCcw,
  Search
} from 'lucide-react';
import { obtenerSesionSupport, type SupportSessionDTO } from '../../adapters/support-core';
import {
  getStockNivel,
  supportMaintenanceAdapter,
  type RepuestoCategoria,
  type RepuestoDTO,
  type StockNivel
} from '../../adapters/support-maintenance.adapter';
import {
  StockNivelTag,
  SupportEmptyPanel,
  SupportErrorPanel,
  SupportForbiddenPanel,
  SupportPageHeader,
  SupportTableSkeleton,
  formatDateTimePE,
  formatNumPE,
  useDebouncedValue,
  useOpenRowHighlight
} from '../../shared/support-ui';
import { DespachoRepuestoDialog, EntradaStockDialog } from './SparePartsDialogs';
import { PageShell } from '@/shared/components/layout/PageShell';

const CATEGORIA_OPTIONS: { label: string; value: RepuestoCategoria }[] = [
  { label: 'RAM', value: 'RAM' },
  { label: 'DISCO', value: 'DISCO' },
  { label: 'FUENTE', value: 'FUENTE' },
  { label: 'PLACA', value: 'PLACA' },
  { label: 'CABLE', value: 'CABLE' },
  { label: 'OTRO', value: 'OTRO' }
];

const NIVEL_OPTIONS: { label: string; value: StockNivel }[] = [
  { label: 'Normal', value: 'NORMAL' },
  { label: 'Stock crítico', value: 'CRITICO' },
  { label: 'Agotado', value: 'AGOTADO' }
];

export function SparePartsScreen() {
  const toast = useRef<Toast>(null);
  const [session, setSession] = useState<SupportSessionDTO | null>(null);

  // Filtros
  const [searchText, setSearchText] = useState('');
  const debouncedQ = useDebouncedValue(searchText, 300);
  const [categoria, setCategoria] = useState<RepuestoCategoria | null>(null);
  const [nivelStock, setNivelStock] = useState<StockNivel | null>(null);
  const [bannerCollapsed, setBannerCollapsed] = useState(false);

  // Datos
  const [items, setItems] = useState<RepuestoDTO[]>([]);
  const [criticosCount, setCriticosCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Diálogos y resaltado de fila abierta
  const [despachoOpen, setDespachoOpen] = useState(false);
  const [selectedRepuesto, setSelectedRepuesto] = useState<RepuestoDTO | null>(null);
  const [entradaOpen, setEntradaOpen] = useState(false);
  const { setActiveRowId, rowClassName } = useOpenRowHighlight();

  useEffect(() => {
    setSession(obtenerSesionSupport('TECNICO'));
  }, []);

  const isAllowed = useMemo(() => {
    if (!session) return true;
    return session.rol !== 'RESPONSABLE_FACULTAD';
  }, [session]);

  const canRegisterEntry = useMemo(
    () => session?.rol === 'ADMIN' || session?.rol === 'RESPONSABLE_LAB',
    [session]
  );

  const loadRepuestos = useCallback(
    (signal?: AbortSignal) => {
      if (!session || !isAllowed) return;
      setLoading(true);
      setError(null);
      supportMaintenanceAdapter
        .listarRepuestos(
          {
            q: debouncedQ || undefined,
            categoria,
            nivelStock
          },
          signal
        )
        .then((res) => {
          setItems(res.items);
          setCriticosCount(res.criticosCount);
        })
        .catch((err) => {
          if (signal?.aborted) return;
          setError(err);
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [session, isAllowed, debouncedQ, categoria, nivelStock]
  );

  useEffect(() => {
    if (!session || !isAllowed) return;
    const controller = new AbortController();
    loadRepuestos(controller.signal);
    return () => controller.abort();
  }, [session, isAllowed, loadRepuestos, reloadKey]);

  const hasActiveFilters = Boolean(searchText.trim() || categoria || nivelStock);

  const handleClearFilters = () => {
    setSearchText('');
    setCategoria(null);
    setNivelStock(null);
  };

  const handleToggleCriticos = () => {
    setNivelStock((prev) => (prev === 'CRITICO' ? null : 'CRITICO'));
  };

  const handleOpenDespacho = (repuesto: RepuestoDTO | null) => {
    setSelectedRepuesto(repuesto);
    if (repuesto) {
      setActiveRowId(repuesto.id);
    }
    setDespachoOpen(true);
  };

  if (session && !isAllowed) {
    return (
      <PageShell>
        <SupportPageHeader
          crumbs={[{ label: 'Soporte', href: '/incidencias' }, { label: 'Almacén de Repuestos' }]}
          title="Almacén de Repuestos TI"
          subtitle="Control de existencias, stock mínimo y despacho vinculado a incidencias"
        />
        <SupportForbiddenPanel rol={session.rol} recurso="Almacén de Repuestos (/almacen-repuestos)" />
      </PageShell>
    );
  }

  return (
    <PageShell variant="viewport">
      <Toast ref={toast} />

      {/* CMP-001: SupportPageHeader */}
      <SupportPageHeader
        crumbs={[{ label: 'Soporte', href: '/incidencias' }, { label: 'Almacén de Repuestos' }]}
        title="Almacén de Repuestos TI"
        subtitle="Control de existencias, reposición y despacho técnico vinculado a tickets activos"
        actions={
          <>
            {canRegisterEntry ? (
              <Button
                type="button"
                label="Registrar Entrada"
                icon={<PackagePlus className="mr-2 h-4 w-4" aria-hidden="true" />}
                outlined
                onClick={() => setEntradaOpen(true)}
              />
            ) : null}
            <Button
              type="button"
              label="Despachar Repuesto"
              icon={<PackageCheck className="mr-2 h-4 w-4" aria-hidden="true" />}
              onClick={() => handleOpenDespacho(null)}
              disabled={items.every((r) => r.stockDisponible === 0)}
            />
          </>
        }
      />

      {/* CMP-002: StockCriticoBanner */}
      {criticosCount > 0 && !bannerCollapsed ? (
        <Message
          severity="warn"
          className="w-full justify-start"
          content={
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleToggleCriticos}
                aria-pressed={nivelStock === 'CRITICO'}
                className="flex flex-1 flex-wrap items-center gap-2 text-left rounded-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-sm font-medium">
                  Existen repuestos en nivel crítico o agotados que requieren reposición.
                </span>
                <Tag
                  severity="warning"
                  value={
                    <span className="text-xs font-semibold tabular-nums">
                      {criticosCount} en alerta · {nivelStock === 'CRITICO' ? 'Filtro activo (quitar)' : 'Clic para filtrar críticos'}
                    </span>
                  }
                />
              </button>
              <Button
                type="button"
                icon={<ChevronUp className="h-4 w-4" aria-hidden="true" />}
                text
                rounded
                aria-label="Ocultar alerta de stock crítico"
                onClick={() => setBannerCollapsed(true)}
                className="min-h-[36px] min-w-[36px]"
              />
            </div>
          }
        />
      ) : null}

      {/* CMP-003: FilterToolbar */}
      <section
        aria-label="Filtros de almacén de repuestos"
        className="flex flex-col gap-3 rounded-brand border border-gray-200 bg-card p-3 shadow-card lg:flex-row lg:items-center"
      >
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
            aria-hidden="true"
          />
          <InputText
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Buscar por código de parte, descripción o estante…"
            aria-label="Buscar repuestos"
            className="w-full pl-9"
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Dropdown
            value={categoria}
            options={CATEGORIA_OPTIONS}
            onChange={(e) => setCategoria((e.value as RepuestoCategoria | null) ?? null)}
            placeholder="Categoría"
            showClear
            aria-label="Filtrar por categoría"
            className="w-full sm:w-44"
          />
          <Dropdown
            value={nivelStock}
            options={NIVEL_OPTIONS}
            onChange={(e) => setNivelStock((e.value as StockNivel | null) ?? null)}
            placeholder="Nivel de stock"
            showClear
            aria-label="Filtrar por nivel de stock"
            className="w-full sm:w-44"
          />
          {hasActiveFilters ? (
            <Button
              type="button"
              label="Limpiar"
              icon={<RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />}
              outlined
              severity="secondary"
              onClick={handleClearFilters}
              className="min-h-[44px]"
            />
          ) : null}
        </div>
      </section>

      {/* CMP-004: RepuestosDataTable (Vista Fija) */}
      <div className="flex min-h-0 flex-1 flex-col">
        {loading ? (
          <SupportTableSkeleton rows={6} columns={7} label="Cargando inventario de repuestos" />
        ) : error ? (
          <SupportErrorPanel
            error={error}
            onRetry={() => setReloadKey((k) => k + 1)}
            title="No se pudo cargar el almacén de repuestos"
          />
        ) : items.length === 0 ? (
          <SupportEmptyPanel
            variant={hasActiveFilters ? 'no-results' : 'first-use'}
            title={
              hasActiveFilters
                ? 'Sin repuestos para los filtros aplicados'
                : 'El almacén de repuestos aún no tiene ítems registrados'
            }
            description={
              hasActiveFilters
                ? 'Ajusta los criterios de búsqueda o limpia los filtros para ver todo el catálogo.'
                : 'Registra la primera entrada de stock para habilitar el despacho a incidencias técnicas.'
            }
            action={
              hasActiveFilters ? (
                <Button
                  type="button"
                  label="Limpiar filtros"
                  outlined
                  onClick={handleClearFilters}
                  className="min-h-[44px]"
                />
              ) : canRegisterEntry ? (
                <Button
                  type="button"
                  label="Registrar Entrada"
                  icon={<PackagePlus className="mr-2 h-4 w-4" aria-hidden="true" />}
                  onClick={() => setEntradaOpen(true)}
                  className="min-h-[44px]"
                />
              ) : undefined
            }
          />
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-brand border border-gray-200 bg-card shadow-card">
            <DataTable
              value={items}
              dataKey="id"
              scrollable
              scrollHeight="flex"
              rowClassName={rowClassName}
              stripedRows
              size="small"
              className="flex-1 min-h-0 text-sm"
              tableStyle={{ minWidth: '58rem' }}
            >
              <Column
                field="codigoParte"
                header="Código Parte"
                sortable
                body={(row: RepuestoDTO) => (
                  <span className="font-mono text-xs font-semibold text-brand-secondary">
                    {row.codigoParte}
                  </span>
                )}
                style={{ width: '11rem' }}
              />
              <Column
                field="descripcion"
                header="Descripción"
                sortable
                body={(row: RepuestoDTO) => (
                  <div className="min-w-[14rem]">
                    <p className="font-medium text-gray-900">{row.descripcion}</p>
                    <p className="text-xs text-gray-500">
                      Actualizado: {formatDateTimePE(row.ultimoMovimientoEn)}
                    </p>
                  </div>
                )}
              />
              <Column
                field="categoria"
                header="Categoría"
                sortable
                body={(row: RepuestoDTO) => (
                  <Tag severity="secondary" value={<span className="text-xs">{row.categoria}</span>} />
                )}
                style={{ width: '7.5rem' }}
              />
              <Column
                field="ubicacionEstante"
                header="Estante"
                sortable
                body={(row: RepuestoDTO) => (
                  <span className="font-mono text-xs text-gray-700">{row.ubicacionEstante}</span>
                )}
                style={{ width: '8rem' }}
              />
              <Column
                field="stockDisponible"
                header="Stock Disp."
                sortable
                align="right"
                body={(row: RepuestoDTO) => {
                  const nivel = getStockNivel(row.stockDisponible, row.stockMinimo);
                  const base = Math.max(row.stockMinimo * 2, row.stockDisponible, 1);
                  const pct = Math.min(100, Math.round((row.stockDisponible / base) * 100));
                  return (
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-semibold tabular-nums text-gray-900">
                        {formatNumPE(row.stockDisponible)} {row.unidadMedida}
                      </span>
                      <ProgressBar
                        value={pct}
                        showValue={false}
                        className="h-1.5 w-24"
                        pt={{
                          value: {
                            className:
                              nivel === 'AGOTADO'
                                ? 'bg-utility-error'
                                : nivel === 'CRITICO'
                                  ? 'bg-utility-warning'
                                  : 'bg-utility-success'
                          }
                        }}
                      />
                    </div>
                  );
                }}
                style={{ width: '9rem' }}
              />
              <Column
                field="stockMinimo"
                header="Mínimo"
                sortable
                align="right"
                body={(row: RepuestoDTO) => (
                  <span className="tabular-nums text-gray-700">
                    {formatNumPE(row.stockMinimo)} {row.unidadMedida}
                  </span>
                )}
                style={{ width: '7rem' }}
              />
              <Column
                header="Nivel"
                body={(row: RepuestoDTO) => (
                  <StockNivelTag nivel={getStockNivel(row.stockDisponible, row.stockMinimo)} />
                )}
                style={{ width: '9.5rem' }}
              />
              <Column
                header="Acciones"
                align="right"
                body={(row: RepuestoDTO) => (
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      label="Despachar"
                      icon={<PackageCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />}
                      size="small"
                      outlined
                      disabled={row.stockDisponible === 0}
                      onClick={() => handleOpenDespacho(row)}
                      className="min-h-[36px]"
                    />
                  </div>
                )}
                style={{ width: '9rem' }}
              />
            </DataTable>
          </div>
        )}
      </div>

      {/* CMP-005 & CMP-006 */}
      {session ? (
        <>
          <DespachoRepuestoDialog
            visible={despachoOpen}
            repuestos={items}
            initialRepuesto={selectedRepuesto}
            rol={session.rol}
            toast={toast}
            onHide={() => setDespachoOpen(false)}
            onSuccess={() => {
              setDespachoOpen(false);
              setReloadKey((k) => k + 1);
            }}
          />
          <EntradaStockDialog
            visible={entradaOpen}
            rol={session.rol}
            toast={toast}
            onHide={() => setEntradaOpen(false)}
            onSuccess={() => {
              setEntradaOpen(false);
              setReloadKey((k) => k + 1);
            }}
          />
        </>
      ) : null}
    </PageShell>
  );
}
