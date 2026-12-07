'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import { SelectButton } from 'primereact/selectbutton';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { Calendar, type CalendarDateTemplateEvent } from 'primereact/calendar';
import { Message } from 'primereact/message';
import { Tag } from 'primereact/tag';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { ProgressBar } from 'primereact/progressbar';
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ListFilter,
  Play,
  Plus,
  RotateCcw
} from 'lucide-react';
import {
  SUPPORT_LABS,
  SUPPORT_TECNICOS,
  obtenerSesionSupport,
  type SupportSessionDTO
} from '../../adapters/support-core';
import {
  supportMaintenanceAdapter,
  type AlertaPreventivoDTO,
  type OrdenPreventivoDTO,
  type PreventiveOrderStatus
} from '../../adapters/support-maintenance.adapter';
import {
  PreventiveStatusTag,
  SupportEmptyPanel,
  SupportErrorPanel,
  SupportForbiddenPanel,
  SupportPageHeader,
  SupportTableSkeleton,
  formatDatePE,
  showSupportErrorToast,
  showSupportSuccessToast,
  useOpenRowHighlight
} from '../../shared/support-ui';
import { EjecutarChecklistDialog, ProgramarOrdenDialog } from './MaintenanceDialogs';
import { PageShell } from '@/shared/components/layout/PageShell';

type ViewMode = 'calendario' | 'lista';

const ESTADO_OPTIONS: { value: PreventiveOrderStatus; label: string }[] = [
  { value: 'PROGRAMADO', label: 'Programado' },
  { value: 'EN_EJECUCION', label: 'En ejecución' },
  { value: 'COMPLETADO', label: 'Completado' },
  { value: 'CANCELADO', label: 'Cancelado' }
];

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getChecklistStats(orden: OrdenPreventivoDTO): { done: number; total: number; pct: number } {
  const list = orden.checklistEjecutado ?? orden.checklistPlantilla;
  const total = list.length;
  const done = list.filter((i) => i.completado).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, total, pct };
}

export function MaintenanceScreen() {
  const toastRef = useRef<Toast | null>(null);
  const [session, setSession] = useState<SupportSessionDTO>(() => obtenerSesionSupport('TECNICO'));

  const [viewMode, setViewMode] = useState<ViewMode>('lista');
  const [ordenes, setOrdenes] = useState<OrdenPreventivoDTO[]>([]);
  const [alertas, setAlertas] = useState<AlertaPreventivoDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  // Filtros
  const [laboratorioId, setLaboratorioId] = useState<string | null>(null);
  const [estado, setEstado] = useState<PreventiveOrderStatus | null>(null);
  const [tecnicoId, setTecnicoId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<(Date | null)[] | null>(null);
  const [alertaFilterOrdenId, setAlertaFilterOrdenId] = useState<string | null>(null);
  const [alertsExpanded, setAlertsExpanded] = useState(true);

  // Calendario
  const [selectedCalDate, setSelectedCalDate] = useState<Date>(new Date('2026-11-25T12:00:00'));

  // Diálogos y acciones
  const [programarOpen, setProgramarOpen] = useState(false);
  const [ejecutarOrden, setEjecutarOrden] = useState<OrdenPreventivoDTO | null>(null);
  const [startingOrderId, setStartingOrderId] = useState<string | null>(null);

  const { setActiveRowId, rowClassName } = useOpenRowHighlight();

  useEffect(() => {
    setSession(obtenerSesionSupport('TECNICO'));
  }, []);

  const fetchData = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await supportMaintenanceAdapter.listarPreventivos(
          { laboratorioId, estado, tecnicoId },
          signal
        );
        setOrdenes(res.ordenes);
        setAlertas(res.alertas);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setError(err);
        showSupportErrorToast(toastRef, err, 'Error al cargar mantenimientos');
      } finally {
        setLoading(false);
      }
    },
    [laboratorioId, estado, tecnicoId]
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchData(controller.signal);
    return () => controller.abort();
  }, [fetchData]);

  const hasFilters = Boolean(
    laboratorioId || estado || tecnicoId || dateRange?.[0] || alertaFilterOrdenId
  );

  const clearFilters = () => {
    setLaboratorioId(null);
    setEstado(null);
    setTecnicoId(null);
    setDateRange(null);
    setAlertaFilterOrdenId(null);
  };

  const filteredOrdenes = useMemo(() => {
    let list = ordenes;
    if (alertaFilterOrdenId) {
      list = list.filter((o) => o.id === alertaFilterOrdenId);
    }
    const start = dateRange?.[0] ? toIsoDate(dateRange[0]) : null;
    const end = dateRange?.[1] ? toIsoDate(dateRange[1]) : null;
    if (start && end) {
      list = list.filter((o) => o.fechaProgramada >= start && o.fechaProgramada <= end);
    } else if (start) {
      list = list.filter((o) => o.fechaProgramada === start);
    }
    return list;
  }, [ordenes, alertaFilterOrdenId, dateRange]);

  const ordersByDate = useMemo(() => {
    const map = new Map<string, OrdenPreventivoDTO[]>();
    for (const o of filteredOrdenes) {
      const existing = map.get(o.fechaProgramada) ?? [];
      existing.push(o);
      map.set(o.fechaProgramada, existing);
    }
    return map;
  }, [filteredOrdenes]);

  const selectedDateIso = toIsoDate(selectedCalDate);
  const selectedDayOrders = ordersByDate.get(selectedDateIso) ?? [];

  const sortedAgendaOrders = useMemo(
    () => [...filteredOrdenes].sort((a, b) => a.fechaProgramada.localeCompare(b.fechaProgramada)),
    [filteredOrdenes]
  );

  const canOperate = session.rol === 'TECNICO' || session.rol === 'ADMIN';
  const canProgramar = session.rol === 'RESPONSABLE_LAB';

  const handleIniciar = async (orden: OrdenPreventivoDTO) => {
    setStartingOrderId(orden.id);
    try {
      const updated = await supportMaintenanceAdapter.iniciarOrdenPreventiva(
        orden.id,
        session.rol
      );
      setOrdenes((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      showSupportSuccessToast(
        toastRef,
        'Mantenimiento iniciado',
        `La orden ${updated.codigoOrden} pasó a estado EN_EJECUCION.`
      );
    } catch (err) {
      showSupportErrorToast(toastRef, err, 'No se pudo iniciar la orden');
    } finally {
      setStartingOrderId(null);
    }
  };

  const handleOpenEjecutar = (orden: OrdenPreventivoDTO) => {
    setActiveRowId(orden.id);
    setEjecutarOrden(orden);
  };

  const dateTemplate = (event: CalendarDateTemplateEvent) => {
    const key = `${event.year}-${String(event.month + 1).padStart(2, '0')}-${String(
      event.day
    ).padStart(2, '0')}`;
    const count = ordersByDate.get(key)?.length ?? 0;
    return (
      <div className="relative flex h-8 w-8 flex-col items-center justify-center">
        <span>{event.day}</span>
        {count > 0 ? (
          <span
            className="mt-0.5 h-1.5 w-1.5 rounded-full bg-brand-primary"
            aria-label={`${count} órdenes`}
          />
        ) : null}
      </div>
    );
  };

  if (session.rol === 'RESPONSABLE_FACULTAD') {
    return (
      <PageShell>
        <Toast ref={toastRef} />
        <SupportPageHeader
          crumbs={[{ label: 'Soporte Técnico' }, { label: 'Mantenimiento Preventivo' }]}
          title="Mantenimiento Preventivo"
          subtitle="Programación y ejecución de órdenes preventivas por laboratorio."
          trace={`Sesión activa: ${session.nombre}`}
        />
        <SupportForbiddenPanel
          rol={session.rol}
          recurso="Mantenimiento Preventivo"
        />
      </PageShell>
    );
  }

  const renderOrderActions = (orden: OrdenPreventivoDTO) => {
    if (!canOperate) return <span className="text-xs text-gray-500">Solo lectura</span>;
    if (orden.estado === 'PROGRAMADO') {
      return (
        <Button
          type="button"
          label="Iniciar"
          icon={<Play className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />}
          size="small"
          outlined
          loading={startingOrderId === orden.id}
          onClick={() => handleIniciar(orden)}
          className="min-h-[36px]"
        />
      );
    }
    if (orden.estado === 'EN_EJECUCION') {
      return (
        <Button
          type="button"
          label="Ejecutar"
          icon={<ClipboardCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />}
          size="small"
          onClick={() => handleOpenEjecutar(orden)}
          className="min-h-[36px]"
        />
      );
    }
    return <span className="text-xs text-gray-500">Finalizada</span>;
  };

  return (
    <PageShell>
      <Toast ref={toastRef} />

      {/* CMP-001: PageHeader */}
      <SupportPageHeader
        crumbs={[{ label: 'Soporte Técnico' }, { label: 'Mantenimiento Preventivo' }]}
        title="Mantenimiento Preventivo"
        subtitle="Programación, calendario y ejecución de checklists preventivos por activo."
        trace={`Sesión activa: ${session.nombre}`}
        actions={
          <>
            <SelectButton
              value={viewMode}
              onChange={(e) => {
                if (e.value) setViewMode(e.value as ViewMode);
              }}
              options={[
                { label: 'Lista', value: 'lista' },
                { label: 'Calendario', value: 'calendario' }
              ]}
              allowEmpty={false}
              aria-label="Cambiar vista de mantenimientos"
            />
            {canProgramar ? (
              <Button
                type="button"
                label="+ Programar Mantenimiento"
                icon={<Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />}
                onClick={() => setProgramarOpen(true)}
              />
            ) : null}
          </>
        }
      />

      {/* CMP-002: AlertasPreventivasBanner */}
      {!loading && !error && alertas.length > 0 ? (
        <Message
          severity="warn"
          className="w-full justify-start"
          content={
            <div className="w-full space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-sm font-semibold">
                    Alertas preventivas ({alertas.length} órdenes vencidas o próximas en ≤ 7 días)
                  </span>
                </div>
                <Button
                  type="button"
                  text
                  size="small"
                  onClick={() => setAlertsExpanded((v) => !v)}
                  icon={
                    alertsExpanded ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )
                  }
                  label={alertsExpanded ? 'Ocultar' : 'Mostrar'}
                  aria-expanded={alertsExpanded}
                />
              </div>
              {alertsExpanded ? (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {alertas.map((alerta) => {
                    const isActive = alertaFilterOrdenId === alerta.ordenId;
                    return (
                      <button
                        key={alerta.id}
                        type="button"
                        onClick={() =>
                          setAlertaFilterOrdenId((prev) =>
                            prev === alerta.ordenId ? null : alerta.ordenId
                          )
                        }
                        aria-pressed={isActive}
                        className={`rounded-brand transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${
                          isActive ? 'ring-2 ring-brand-primary' : ''
                        }`}
                      >
                        <Tag
                          severity={alerta.nivel === 'VENCIDA' ? 'danger' : 'warning'}
                          value={
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                              <span>
                                {alerta.codigoOrden} · {alerta.laboratorioCodigo}
                              </span>
                              <span>
                                {alerta.diasRestantes < 0
                                  ? `(Vencida hace ${Math.abs(alerta.diasRestantes)}d)`
                                  : alerta.diasRestantes === 0
                                    ? '(Hoy)'
                                    : `(En ${alerta.diasRestantes}d)`}
                              </span>
                            </span>
                          }
                        />
                      </button>
                    );
                  })}
                  {alertaFilterOrdenId ? (
                    <Button
                      type="button"
                      label="Ver todas"
                      text
                      size="small"
                      onClick={() => setAlertaFilterOrdenId(null)}
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
          }
        />
      ) : null}

      {/* CMP-003: FilterToolbar */}
      <section
        aria-label="Filtros de mantenimiento preventivo"
        className="flex flex-col gap-3 rounded-brand border border-gray-200 bg-card p-4 shadow-card lg:flex-row lg:items-end"
      >
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="flt-mnt-lab" className="text-xs font-semibold text-gray-700">
              Laboratorio
            </label>
            <Dropdown
              inputId="flt-mnt-lab"
              value={laboratorioId}
              options={SUPPORT_LABS.map((l) => ({
                value: l.id,
                label: `${l.codigoSala} — ${l.nombre}`
              }))}
              onChange={(e) => setLaboratorioId((e.value as string | null) ?? null)}
              placeholder="Todos los laboratorios"
              showClear
              className="w-full"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="flt-mnt-estado" className="text-xs font-semibold text-gray-700">
              Estado
            </label>
            <Dropdown
              inputId="flt-mnt-estado"
              value={estado}
              options={ESTADO_OPTIONS}
              onChange={(e) => setEstado((e.value as PreventiveOrderStatus | null) ?? null)}
              placeholder="Todos los estados"
              showClear
              className="w-full"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="flt-mnt-tecnico" className="text-xs font-semibold text-gray-700">
              Técnico
            </label>
            <Dropdown
              inputId="flt-mnt-tecnico"
              value={tecnicoId}
              options={SUPPORT_TECNICOS.map((t) => ({
                value: t.id,
                label: t.nombreCompleto
              }))}
              onChange={(e) => setTecnicoId((e.value as string | null) ?? null)}
              placeholder="Todos los técnicos"
              showClear
              className="w-full"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="flt-mnt-fechas" className="text-xs font-semibold text-gray-700">
              Rango de fechas
            </label>
            <Calendar
              inputId="flt-mnt-fechas"
              value={dateRange}
              onChange={(e) => setDateRange((e.value as (Date | null)[] | null) ?? null)}
              selectionMode="range"
              dateFormat="dd/mm/yy"
              showIcon
              readOnlyInput
              placeholder="Desde — Hasta"
              className="w-full"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            label="Limpiar"
            icon={<RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />}
            outlined
            disabled={!hasFilters}
            onClick={clearFilters}
            className="min-h-[42px]"
          />
        </div>
      </section>

      {/* Estados de carga / error / vacío / datos */}
      {loading ? (
        <SupportTableSkeleton rows={6} columns={7} label="Cargando órdenes preventivas" />
      ) : error ? (
        <SupportErrorPanel error={error} onRetry={() => void fetchData()} />
      ) : filteredOrdenes.length === 0 ? (
        hasFilters ? (
          <SupportEmptyPanel
            variant="no-results"
            title="Sin órdenes para los filtros aplicados"
            description="Ajusta el laboratorio, estado, técnico o rango de fechas para visualizar órdenes."
            action={
              <Button
                type="button"
                label="Limpiar filtros"
                icon={<ListFilter className="mr-1.5 h-4 w-4" aria-hidden="true" />}
                outlined
                onClick={clearFilters}
              />
            }
          />
        ) : (
          <SupportEmptyPanel
            variant="first-use"
            title="Aún no hay órdenes preventivas programadas"
            description="Programa mantenimientos preventivos periódicos para asegurar la continuidad operativa de los equipos."
            action={
              canProgramar ? (
                <Button
                  type="button"
                  label="+ Programar Mantenimiento"
                  icon={<Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />}
                  onClick={() => setProgramarOpen(true)}
                />
              ) : undefined
            }
          />
        )
      ) : viewMode === 'calendario' ? (
        /* CMP-004: Vista Calendario (desktop inline + panel lateral; móvil agenda) */
        <section aria-label="Calendario de mantenimientos preventivos" className="space-y-4">
          {/* Desktop >= 768px */}
          <div className="hidden gap-4 md:grid md:grid-cols-12">
            <div className="rounded-brand border border-gray-200 bg-card p-4 shadow-card md:col-span-7">
              <Calendar
                inline
                value={selectedCalDate}
                onChange={(e) => {
                  if (e.value instanceof Date) setSelectedCalDate(e.value);
                }}
                dateTemplate={dateTemplate}
                className="w-full"
              />
            </div>

            <div className="flex flex-col gap-3 rounded-brand border border-gray-200 bg-card p-4 shadow-card md:col-span-5">
              <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                  <h2 className="font-heading text-base font-semibold text-gray-900 tabular-nums">
                    Órdenes del {formatDatePE(selectedDateIso)}
                  </h2>
                </div>
                <span className="text-xs font-medium text-gray-500 tabular-nums">
                  {selectedDayOrders.length} orden(es)
                </span>
              </div>

              {selectedDayOrders.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  No hay mantenimientos programados para esta fecha.
                </p>
              ) : (
                <ul className="space-y-3 overflow-y-auto max-h-[420px] pr-1">
                  {selectedDayOrders.map((orden) => {
                    const stats = getChecklistStats(orden);
                    return (
                      <li
                        key={orden.id}
                        className="rounded-brand border border-gray-200 bg-accent-ivory p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-brand-primary tabular-nums">
                              {orden.codigoOrden} · {orden.laboratorioCodigo}
                            </p>
                            <p className="truncate text-sm font-semibold text-gray-900" title={orden.activoDenominacion}>
                              {orden.activoDenominacion}
                            </p>
                            <p className="text-xs text-gray-600">{orden.tecnicoAsignadoNombre}</p>
                          </div>
                          <PreventiveStatusTag status={orden.estado} />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-gray-600 tabular-nums">
                            <span>Checklist</span>
                            <span>
                              {stats.done}/{stats.total} ({stats.pct}%)
                            </span>
                          </div>
                          <ProgressBar value={stats.pct} showValue={false} className="h-2" />
                        </div>

                        <div className="flex justify-end pt-1">{renderOrderActions(orden)}</div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Mobile < 768px: Agenda cronológica limpia */}
          <div className="space-y-3 md:hidden">
            {sortedAgendaOrders.map((orden) => {
              const stats = getChecklistStats(orden);
              return (
                <article
                  key={orden.id}
                  className="rounded-brand border border-gray-200 bg-card p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-brand-primary tabular-nums">
                        {formatDatePE(orden.fechaProgramada)} · {orden.codigoOrden}
                      </p>
                      <h3 className="text-sm font-semibold text-gray-900">
                        {orden.activoDenominacion}
                      </h3>
                      <p className="text-xs text-gray-600">
                        {orden.laboratorioCodigo} · {orden.tecnicoAsignadoNombre}
                      </p>
                    </div>
                    <PreventiveStatusTag status={orden.estado} />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-600 tabular-nums">
                      <span>Avance de checklist</span>
                      <span>
                        {stats.done}/{stats.total} ({stats.pct}%)
                      </span>
                    </div>
                    <ProgressBar value={stats.pct} showValue={false} className="h-2" />
                  </div>

                  <div className="flex justify-end">{renderOrderActions(orden)}</div>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        /* CMP-005: Vista Lista (DataTable Vista Fija) */
        <section
          aria-label="Listado de órdenes de mantenimiento preventivo"
          className="flex h-[calc(100vh-22rem)] min-h-[380px] flex-col rounded-brand border border-gray-200 bg-card shadow-card overflow-hidden"
        >
          <DataTable
            value={filteredOrdenes}
            dataKey="id"
            scrollable
            scrollHeight="flex"
            paginator
            rows={10}
            rowsPerPageOptions={[10, 20, 50]}
            rowClassName={rowClassName}
            emptyMessage="No hay órdenes registradas."
            className="flex-1 text-sm"
          >
            <Column
              field="codigoOrden"
              header="Orden"
              sortable
              style={{ minWidth: '8.5rem' }}
              body={(row: OrdenPreventivoDTO) => (
                <span className="font-semibold text-brand-primary tabular-nums">
                  {row.codigoOrden}
                </span>
              )}
            />
            <Column
              field="activoDenominacion"
              header="Activo"
              sortable
              style={{ minWidth: '15rem' }}
              body={(row: OrdenPreventivoDTO) => (
                <div className="min-w-0">
                  <p className="truncate font-medium text-gray-900 max-w-[240px]" title={row.activoDenominacion}>
                    {row.activoDenominacion}
                  </p>
                  <p className="text-xs text-gray-500 tabular-nums">{row.codigoPatrimonial}</p>
                </div>
              )}
            />
            <Column
              field="laboratorioCodigo"
              header="Laboratorio"
              sortable
              style={{ minWidth: '8rem' }}
              body={(row: OrdenPreventivoDTO) => (
                <span className="font-medium text-gray-800">{row.laboratorioCodigo}</span>
              )}
            />
            <Column
              field="tecnicoAsignadoNombre"
              header="Técnico"
              sortable
              style={{ minWidth: '12rem' }}
              body={(row: OrdenPreventivoDTO) => (
                <span className="truncate block max-w-[200px]" title={row.tecnicoAsignadoNombre}>
                  {row.tecnicoAsignadoNombre}
                </span>
              )}
            />
            <Column
              field="fechaProgramada"
              header="Fecha"
              sortable
              style={{ minWidth: '7.5rem' }}
              body={(row: OrdenPreventivoDTO) => (
                <span className="tabular-nums text-gray-800">
                  {formatDatePE(row.fechaProgramada)}
                </span>
              )}
            />
            <Column
              header="Checklist"
              style={{ minWidth: '10rem' }}
              body={(row: OrdenPreventivoDTO) => {
                const stats = getChecklistStats(row);
                return (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-600 tabular-nums">
                      <span>
                        {stats.done}/{stats.total}
                      </span>
                      <span>{stats.pct}%</span>
                    </div>
                    <ProgressBar value={stats.pct} showValue={false} className="h-2" />
                  </div>
                );
              }}
            />
            <Column
              field="estado"
              header="Estado"
              sortable
              style={{ minWidth: '9.5rem' }}
              body={(row: OrdenPreventivoDTO) => <PreventiveStatusTag status={row.estado} />}
            />
            <Column
              header="Acciones"
              style={{ minWidth: '8.5rem' }}
              body={(row: OrdenPreventivoDTO) => renderOrderActions(row)}
            />
          </DataTable>
        </section>
      )}

      {/* Diálogos */}
      <ProgramarOrdenDialog
        visible={programarOpen}
        rol={session.rol}
        onHide={() => setProgramarOpen(false)}
        onCreated={(created) => {
          setOrdenes((prev) => [created, ...prev]);
          void fetchData();
        }}
        toast={toastRef}
      />

      <EjecutarChecklistDialog
        visible={Boolean(ejecutarOrden)}
        orden={ejecutarOrden}
        rol={session.rol}
        onHide={() => setEjecutarOrden(null)}
        onCompleted={(updated) => {
          setOrdenes((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        }}
        toast={toastRef}
      />
    </PageShell>
  );
}
