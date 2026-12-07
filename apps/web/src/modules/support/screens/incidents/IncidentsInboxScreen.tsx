'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Toolbar } from 'primereact/toolbar';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Paginator, type PaginatorPageChangeEvent } from 'primereact/paginator';
import { Toast } from 'primereact/toast';
import { Tag } from 'primereact/tag';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Eye,
  FilterX,
  Plus,
  Search,
  Wrench,
  XCircle
} from 'lucide-react';
import {
  SUPPORT_LABS,
  obtenerSesionSupport,
  type SupportSessionDTO
} from '../../adapters/support-core';
import {
  getAllowedIncidentActions,
  supportIncidentsAdapter,
  type IncidentCategory,
  type IncidentKpiSummaryDTO,
  type IncidentPriority,
  type IncidentStatus,
  type TicketIncidenciaDTO
} from '../../adapters/support-incidents.adapter';
import {
  IncidentPriorityTag,
  IncidentStatusTag,
  SupportEmptyPanel,
  SupportErrorPanel,
  SupportKpiCard,
  SupportKpiSkeleton,
  SupportPageHeader,
  SupportTableSkeleton,
  formatDateTimePE,
  formatNumPE,
  showSupportErrorToast,
  useDebouncedValue,
  useOpenRowHighlight
} from '../../shared/support-ui';
import { CancelarIncidenciaDialog, RegistroIncidenciaDialog } from './IncidentDialogs';

const STATUS_OPTIONS: { label: string; value: IncidentStatus }[] = [
  { label: 'Registrada', value: 'REGISTRADA' },
  { label: 'Asignada', value: 'ASIGNADA' },
  { label: 'En diagnóstico', value: 'EN_DIAGNOSTICO' },
  { label: 'En atención', value: 'EN_ATENCION' },
  { label: 'Resuelta', value: 'RESUELTA' },
  { label: 'Cerrada', value: 'CERRADA' },
  { label: 'Cancelada', value: 'CANCELADA' }
];

const PRIORITY_OPTIONS: { label: string; value: IncidentPriority }[] = [
  { label: 'Crítica', value: 'CRITICA' },
  { label: 'Alta', value: 'ALTA' },
  { label: 'Media', value: 'MEDIA' },
  { label: 'Baja', value: 'BAJA' }
];

const CATEGORY_OPTIONS: { label: string; value: IncidentCategory }[] = [
  { label: 'Hardware TI', value: 'HARDWARE' },
  { label: 'Software / Licencias', value: 'SOFTWARE' },
  { label: 'Redes', value: 'RED' },
  { label: 'Eléctrica / UPS', value: 'ELECTRICA' },
  { label: 'Instrumental', value: 'INSTRUMENTAL' },
  { label: 'Otra', value: 'OTRA' }
];

const EMPTY_KPIS: IncidentKpiSummaryDTO = {
  registradas: 0,
  enAtencion: 0,
  criticas: 0,
  resueltasPorCerrar: 0
};

export function IncidentsInboxScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toastRef = useRef<Toast | null>(null);

  const [sesion, setSesion] = useState<SupportSessionDTO>(() => obtenerSesionSupport());

  // Estado sincronizado desde URL query params
  const urlQ = searchParams.get('q') ?? '';
  const urlEstado = (searchParams.get('estado') as IncidentStatus | null) || null;
  const urlPrioridad = (searchParams.get('prioridad') as IncidentPriority | null) || null;
  const urlCategoria = (searchParams.get('categoria') as IncidentCategory | null) || null;
  const urlLab = searchParams.get('lab') || null;
  const urlPage = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const rawPageSize = Number(searchParams.get('pageSize') ?? '10') || 10;
  const urlPageSize = [10, 25, 50].includes(rawPageSize) ? rawPageSize : 10;

  const [searchInput, setSearchInput] = useState(urlQ);
  const debouncedQ = useDebouncedValue(searchInput, 300);

  const [items, setItems] = useState<TicketIncidenciaDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [kpis, setKpis] = useState<IncidentKpiSummaryDTO>(EMPTY_KPIS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [registerOpen, setRegisterOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<TicketIncidenciaDTO | null>(null);
  const { setActiveRowId, rowClassName } = useOpenRowHighlight();

  useEffect(() => {
    setSesion(obtenerSesionSupport());
  }, [searchParams]);

  useEffect(() => {
    setSearchInput(urlQ);
  }, [urlQ]);

  const updateQueryParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === '') {
          next.delete(k);
        } else {
          next.set(k, v);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Sincronizar búsqueda debounced hacia URL
  useEffect(() => {
    if (debouncedQ !== urlQ) {
      updateQueryParams({ q: debouncedQ || null, page: '1' });
    }
  }, [debouncedQ, urlQ, updateQueryParams]);

  const hasActiveFilters = Boolean(
    urlQ || urlEstado || urlPrioridad || urlCategoria || urlLab
  );

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const res = await supportIncidentsAdapter.listar(
        {
          page: urlPage,
          pageSize: urlPageSize,
          q: urlQ || undefined,
          estado: urlEstado,
          prioridad: urlPrioridad,
          categoria: urlCategoria,
          laboratorioId: urlLab
        },
        signal
      );
      setItems(res.items);
      setTotal(res.total);
      setKpis(res.kpis);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(err);
      showSupportErrorToast(toastRef, err, 'Error al cargar incidencias');
    } finally {
      setLoading(false);
    }
  }, [urlPage, urlPageSize, urlQ, urlEstado, urlPrioridad, urlCategoria, urlLab]);

  useEffect(() => {
    const controller = new AbortController();
    void loadData(controller.signal);
    return () => controller.abort();
  }, [loadData, reloadNonce]);

  const clearFilters = () => {
    setSearchInput('');
    updateQueryParams({
      q: null,
      estado: null,
      prioridad: null,
      categoria: null,
      lab: null,
      page: '1'
    });
  };

  const canCreate = sesion.rol === 'RESPONSABLE_LAB' || sesion.rol === 'TECNICO';

  const preserveSimQuery = useMemo(() => {
    const p = new URLSearchParams();
    const rol = searchParams.get('rol');
    const sim = searchParams.get('simular');
    if (rol) p.set('rol', rol);
    if (sim) p.set('simular', sim);
    const s = p.toString();
    return s ? `?${s}` : '';
  }, [searchParams]);

  const handlePageChange = (e: PaginatorPageChangeEvent) => {
    updateQueryParams({
      page: String(e.page + 1),
      pageSize: String(e.rows)
    });
  };

  const toggleKpiEstado = (target: IncidentStatus) => {
    updateQueryParams({
      estado: urlEstado === target ? null : target,
      page: '1'
    });
  };

  const toggleKpiPrioridad = (target: IncidentPriority) => {
    updateQueryParams({
      prioridad: urlPrioridad === target ? null : target,
      page: '1'
    });
  };

  return (
    <div className="space-y-6">
      <Toast ref={toastRef} position="top-right" />

      <SupportPageHeader
        crumbs={[{ label: 'Soporte y Mesa de Ayuda' }, { label: 'Incidencias' }]}
        title="Bandeja de Incidencias"
        subtitle={
          <>
            Trazabilidad de fallas en equipos e instrumental · Rol vigente:{' '}
            <strong className="text-gray-900">{sesion.rol}</strong>
          </>
        }
        actions={
          canCreate ? (
            <Button
              type="button"
              label="Registrar Incidencia"
              icon={<Plus className="mr-2 h-4 w-4" aria-hidden="true" />}
              onClick={() => setRegisterOpen(true)}
            />
          ) : undefined
        }
      />

      {/* KPIs clickables */}
      {loading && items.length === 0 && !error ? (
        <SupportKpiSkeleton count={4} />
      ) : (
        <section aria-label="Resumen operativo de incidencias" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SupportKpiCard
            label="Registradas"
            value={formatNumPE(kpis.registradas)}
            hint="Pendientes de asignación técnica"
            tone="info"
            active={urlEstado === 'REGISTRADA'}
            onClick={() => toggleKpiEstado('REGISTRADA')}
            icon={<Clock className="h-4 w-4" />}
          />
          <SupportKpiCard
            label="En Atención"
            value={formatNumPE(kpis.enAtencion)}
            hint="Asignadas, en diagnóstico o atención"
            tone="warning"
            active={urlEstado === 'EN_ATENCION'}
            onClick={() => toggleKpiEstado('EN_ATENCION')}
            icon={<Wrench className="h-4 w-4" />}
          />
          <SupportKpiCard
            label="Críticas"
            value={formatNumPE(kpis.criticas)}
            hint="Prioridad CRÍTICA abiertas"
            tone="danger"
            active={urlPrioridad === 'CRITICA'}
            onClick={() => toggleKpiPrioridad('CRITICA')}
            icon={<AlertOctagon className="h-4 w-4" />}
          />
          <SupportKpiCard
            label="Resueltas por cerrar"
            value={formatNumPE(kpis.resueltasPorCerrar)}
            hint="Esperan conformidad de laboratorio"
            tone="success"
            active={urlEstado === 'RESUELTA'}
            onClick={() => toggleKpiEstado('RESUELTA')}
            icon={<CheckCircle2 className="h-4 w-4" />}
          />
        </section>
      )}

      {/* Toolbar de filtros */}
      <Toolbar
        className="rounded-brand border border-gray-200 bg-card p-3 shadow-card gap-3"
        start={
          <div className="flex w-full flex-wrap items-center gap-2.5">
            <span className="relative flex-1 min-w-[220px]">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
              />
              <InputText
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar por código, falla o código patrimonial..."
                aria-label="Buscar incidencias"
                className="w-full pl-9"
              />
            </span>

            <Dropdown
              value={urlEstado}
              options={STATUS_OPTIONS}
              optionLabel="label"
              optionValue="value"
              showClear
              placeholder="Estado"
              aria-label="Filtrar por estado"
              onChange={(e) => updateQueryParams({ estado: e.value ?? null, page: '1' })}
              className="w-full sm:w-44"
            />

            <Dropdown
              value={urlPrioridad}
              options={PRIORITY_OPTIONS}
              optionLabel="label"
              optionValue="value"
              showClear
              placeholder="Prioridad"
              aria-label="Filtrar por prioridad"
              onChange={(e) => updateQueryParams({ prioridad: e.value ?? null, page: '1' })}
              className="w-full sm:w-40"
            />

            <Dropdown
              value={urlCategoria}
              options={CATEGORY_OPTIONS}
              optionLabel="label"
              optionValue="value"
              showClear
              placeholder="Categoría"
              aria-label="Filtrar por categoría"
              onChange={(e) => updateQueryParams({ categoria: e.value ?? null, page: '1' })}
              className="w-full sm:w-44"
            />

            <Dropdown
              value={urlLab}
              options={SUPPORT_LABS}
              optionLabel="codigoSala"
              optionValue="id"
              showClear
              filter
              placeholder="Laboratorio"
              aria-label="Filtrar por laboratorio"
              onChange={(e) => updateQueryParams({ lab: e.value ?? null, page: '1' })}
              className="w-full sm:w-44"
            />
          </div>
        }
        end={
          <Button
            type="button"
            label="Limpiar filtros"
            icon={<FilterX className="mr-2 h-4 w-4" aria-hidden="true" />}
            outlined
            disabled={!hasActiveFilters}
            onClick={clearFilters}
            className="min-h-[44px] shrink-0"
          />
        }
      />

      {/* Contenido principal: Loading / Error / Empty / Vista Fija DataTable */}
      {loading ? (
        <SupportTableSkeleton rows={7} columns={7} label="Cargando incidencias" />
      ) : error ? (
        <SupportErrorPanel
          error={error}
          onRetry={() => setReloadNonce((n) => n + 1)}
          title="No se pudo obtener la bandeja de incidencias"
        />
      ) : items.length === 0 ? (
        hasActiveFilters ? (
          <SupportEmptyPanel
            variant="no-results"
            title="Sin incidencias para los filtros seleccionados"
            description="Ajusta los criterios de búsqueda, estado o laboratorio para visualizar resultados."
            action={
              <Button
                type="button"
                label="Limpiar filtros"
                outlined
                onClick={clearFilters}
                className="min-h-[44px]"
              />
            }
          />
        ) : (
          <SupportEmptyPanel
            variant="first-use"
            title="Aún no hay incidencias registradas"
            description="Cuando se reporte una falla en un activo de laboratorio, aparecerá aquí para su asignación y atención."
            action={
              canCreate ? (
                <Button
                  type="button"
                  label="Registrar primera incidencia"
                  icon={<Plus className="mr-2 h-4 w-4" aria-hidden="true" />}
                  onClick={() => setRegisterOpen(true)}
                  className="min-h-[44px]"
                />
              ) : undefined
            }
          />
        )
      ) : (
        <section aria-label="Listado de incidencias" className="rounded-brand border border-gray-200 bg-card shadow-card overflow-hidden">
          <div className="flex flex-col md:h-[520px]">
            <DataTable
              value={items}
              dataKey="id"
              scrollable
              scrollHeight="flex"
              rowClassName={rowClassName}
              size="small"
              stripedRows
              className="flex-1 min-h-0 text-sm"
            >
              <Column
                field="codigoTicket"
                header="Código"
                style={{ minWidth: '145px' }}
                body={(row: TicketIncidenciaDTO) => (
                  <Link
                    href={`/incidencias/${row.id}${preserveSimQuery}`}
                    onClick={() => setActiveRowId(row.id)}
                    className="font-mono font-semibold text-link hover:text-link-hover hover:underline tabular-nums"
                  >
                    {row.codigoTicket}
                  </Link>
                )}
              />
              <Column
                field="tituloFalla"
                header="Falla reportada"
                style={{ minWidth: '250px', maxWidth: '320px' }}
                body={(row: TicketIncidenciaDTO) => (
                  <div className="min-w-0">
                    <p className="truncate font-medium text-gray-900" title={row.tituloFalla}>
                      {row.tituloFalla}
                    </p>
                    {row.afectaPracticaEnCurso ? (
                      <Tag severity="danger" value="Afecta práctica" className="mt-1" />
                    ) : null}
                  </div>
                )}
              />
              <Column
                header="Activo y Laboratorio"
                style={{ minWidth: '230px', maxWidth: '280px' }}
                body={(row: TicketIncidenciaDTO) => (
                  <div className="min-w-0">
                    <p
                      className="truncate font-medium text-gray-800"
                      title={`${row.codigoPatrimonial} · ${row.activoDenominacion}`}
                    >
                      <span className="font-mono text-xs text-gray-600 tabular-nums mr-1.5">
                        {row.codigoPatrimonial}
                      </span>
                      {row.activoDenominacion}
                    </p>
                    <p className="truncate text-xs text-gray-600" title={row.laboratorioNombre}>
                      {row.laboratorioCodigo} · {row.laboratorioNombre}
                    </p>
                  </div>
                )}
              />
              <Column
                field="categoriaFalla"
                header="Categoría"
                style={{ minWidth: '130px' }}
                body={(row: TicketIncidenciaDTO) => (
                  <span className="text-xs font-medium text-gray-700">{row.categoriaFalla}</span>
                )}
              />
              <Column
                field="prioridad"
                header="Prioridad"
                style={{ minWidth: '130px' }}
                body={(row: TicketIncidenciaDTO) => <IncidentPriorityTag priority={row.prioridad} />}
              />
              <Column
                field="estado"
                header="Estado"
                style={{ minWidth: '160px' }}
                body={(row: TicketIncidenciaDTO) => <IncidentStatusTag status={row.estado} />}
              />
              <Column
                field="actualizadoEn"
                header="Actualizado"
                style={{ minWidth: '155px' }}
                body={(row: TicketIncidenciaDTO) => (
                  <span className="text-xs text-gray-700 tabular-nums">
                    {formatDateTimePE(row.actualizadoEn)}
                  </span>
                )}
              />
              <Column
                header="Acciones"
                frozen
                alignFrozen="right"
                style={{ minWidth: '120px' }}
                body={(row: TicketIncidenciaDTO) => {
                  const allowed = getAllowedIncidentActions(row.estado, sesion.rol);
                  return (
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        text
                        rounded
                        aria-label={`Ver detalle de ${row.codigoTicket}`}
                        tooltip="Ver detalle 360"
                        tooltipOptions={{ position: 'top' }}
                        icon={<Eye className="h-4 w-4" aria-hidden="true" />}
                        onClick={() => {
                          setActiveRowId(row.id);
                          router.push(`/incidencias/${row.id}${preserveSimQuery}`);
                        }}
                      />
                      {allowed.canCancel ? (
                        <Button
                          type="button"
                          text
                          rounded
                          severity="danger"
                          aria-label={`Cancelar ${row.codigoTicket}`}
                          tooltip="Cancelar incidencia"
                          tooltipOptions={{ position: 'top' }}
                          icon={<XCircle className="h-4 w-4" aria-hidden="true" />}
                          onClick={() => {
                            setActiveRowId(row.id);
                            setCancelTarget(row);
                          }}
                        />
                      ) : null}
                    </div>
                  );
                }}
              />
            </DataTable>
          </div>

          <Paginator
            first={(urlPage - 1) * urlPageSize}
            rows={urlPageSize}
            totalRecords={total}
            rowsPerPageOptions={[10, 25, 50]}
            onPageChange={handlePageChange}
            template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
            currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} incidencias"
            className="border-t border-gray-200 bg-card"
          />
        </section>
      )}

      <RegistroIncidenciaDialog
        visible={registerOpen}
        onHide={() => setRegisterOpen(false)}
        sesion={sesion}
        onCreated={() => setReloadNonce((n) => n + 1)}
        toastRef={toastRef}
      />

      <CancelarIncidenciaDialog
        visible={Boolean(cancelTarget)}
        ticket={cancelTarget}
        onHide={() => setCancelTarget(null)}
        sesion={sesion}
        onCancelled={() => setReloadNonce((n) => n + 1)}
        toastRef={toastRef}
      />
    </div>
  );
}
