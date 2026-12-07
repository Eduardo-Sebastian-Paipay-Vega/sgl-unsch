'use client';

/**
 * SCR-013 · Traslados, Bajas Patrimoniales y Préstamos Externos.
 * Ruta `/activos/movimientos` · RF-042 (R2), RF-043 (R2), RF-048 (R3 · P-09).
 *
 * Orquesta CMP-001..CMP-006:
 *  - TabView con `renderActiveOnly`; cada pestaña consulta su API solo al visitarse por primera vez.
 *  - Historial inmutable: sin edición ni borrado de movimientos.
 *  - 5 UI States: Ideal, Loading (TableSkeleton), Empty dual, Error con Reintentar +
 *    Toast sticky y correlationId, Partial/Overflow (Tooltip + paginación servidor).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { Toast } from 'primereact/toast';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { Message } from 'primereact/message';
import { Plus, ShieldX } from 'lucide-react';
import { PageShell } from '@/shared/components/layout/PageShell';
import { assetsOpsAdapter } from '../adapters/assets-ops.adapter';
import type {
  EstadoTraslado,
  FiltroEstadoPrestamo,
  RegistrarMovimientoResult,
  SituacionPatrimonialOps,
  TipoMovimiento
} from '../adapters/assets-ops.types';
import {
  EmptyPanel,
  ErrorPanel,
  OpsPageHeader,
  ReleaseNote,
  TableSkeleton,
  showErrorToast,
  showSuccessToast
} from '../ops-shared/components';
import { useAsyncQuery, useDebouncedValue, useOpsSession } from '../ops-shared/hooks';
import {
  EMPTY_FILTERS,
  MovementFilterBar,
  MovementTypeTabs,
  hasActiveFilters,
  type MovementTab,
  type TabFilters
} from './MovementTypeTabs';
import { BajasTable, PrestamosTable, TrasladosTable } from './MovementsDataTable';
import { MovementRequestDialog } from './MovementRequestDialog';
import { downloadBlob } from '../reconciliation/reconciliation-visual';
import { ApprovalAndDictamenDialog, type MovementActionTarget } from './ApprovalAndDictamenDialog';

const PAGE_SIZE = 10;

const TRASLADO_ESTADOS: Array<{ label: string; value: string }> = [
  { label: 'Todos los estados', value: 'TODOS' },
  { label: 'Pendiente de aprobación', value: 'PENDIENTE_APROBACION' },
  { label: 'Pendiente de recepción', value: 'PENDIENTE_RECEPCION' },
  { label: 'Aplicado', value: 'APLICADO' },
  { label: 'Rechazado', value: 'RECHAZADO' },
  { label: 'Cancelado', value: 'CANCELADO' }
];

const BAJA_ESTADOS: Array<{ label: string; value: string }> = [
  { label: 'Todas las situaciones', value: 'TODOS' },
  { label: 'Baja en trámite', value: 'BAJA_EN_TRAMITE' },
  { label: 'De baja (terminal)', value: 'DE_BAJA' }
];

const PRESTAMO_ESTADOS: Array<{ label: string; value: string }> = [
  { label: 'Todos los préstamos', value: 'TODOS' },
  { label: 'Vigentes (prestados)', value: 'VIGENTE' },
  { label: 'Devueltos', value: 'DEVUELTO' }
];


export function MovementsScreen() {
  const toast = useRef<Toast>(null);
  const session = useOpsSession('ADMIN');
  const rol = session?.rol ?? null;
  const canView = rol === 'ADMIN' || rol === 'RESPONSABLE_LAB' || rol === 'TECNICO';
  const canCreate = rol === 'ADMIN' || rol === 'RESPONSABLE_LAB';

  const [activeTab, setActiveTab] = useState<MovementTab>('TRASLADOS');
  const [visited, setVisited] = useState<ReadonlySet<MovementTab>>(() => new Set(['TRASLADOS']));
  const [filters, setFilters] = useState<Record<MovementTab, TabFilters>>({
    TRASLADOS: EMPTY_FILTERS,
    BAJAS: EMPTY_FILTERS,
    PRESTAMOS: EMPTY_FILTERS
  });
  const [paging, setPaging] = useState<Record<MovementTab, { first: number; rows: number }>>({
    TRASLADOS: { first: 0, rows: PAGE_SIZE },
    BAJAS: { first: 0, rows: PAGE_SIZE },
    PRESTAMOS: { first: 0, rows: PAGE_SIZE }
  });

  const qTraslados = useDebouncedValue(filters.TRASLADOS.texto, 300);
  const qBajas = useDebouncedValue(filters.BAJAS.texto, 300);
  const qPrestamos = useDebouncedValue(filters.PRESTAMOS.texto, 300);

  const [requestOpen, setRequestOpen] = useState(false);
  const [actionTarget, setActionTarget] = useState<MovementActionTarget | null>(null);
  const [lastOpenedId, setLastOpenedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const alcance = canView ? assetsOpsAdapter.obtenerAlcanceSesion() : { laboratorio_id: null };
  const labs = useAsyncQuery((s) => assetsOpsAdapter.listarLaboratorios(s), [], { enabled: canView });

  const traslados = useAsyncQuery(
    (s) =>
      assetsOpsAdapter.listarTraslados(
        {
          texto: qTraslados,
          estado: filters.TRASLADOS.estado as EstadoTraslado | 'TODOS',
          first: paging.TRASLADOS.first,
          rows: paging.TRASLADOS.rows
        },
        s
      ),
    [qTraslados, filters.TRASLADOS.estado, paging.TRASLADOS.first, paging.TRASLADOS.rows],
    { enabled: canView && visited.has('TRASLADOS') }
  );

  const bajas = useAsyncQuery(
    (s) =>
      assetsOpsAdapter.listarBajas(
        {
          texto: qBajas,
          estado: filters.BAJAS.estado as SituacionPatrimonialOps | 'TODOS',
          first: paging.BAJAS.first,
          rows: paging.BAJAS.rows
        },
        s
      ),
    [qBajas, filters.BAJAS.estado, paging.BAJAS.first, paging.BAJAS.rows],
    { enabled: canView && visited.has('BAJAS') }
  );

  const prestamos = useAsyncQuery(
    (s) =>
      assetsOpsAdapter.listarPrestamos(
        {
          texto: qPrestamos,
          estado: filters.PRESTAMOS.estado as FiltroEstadoPrestamo,
          first: paging.PRESTAMOS.first,
          rows: paging.PRESTAMOS.rows
        },
        s
      ),
    [qPrestamos, filters.PRESTAMOS.estado, paging.PRESTAMOS.first, paging.PRESTAMOS.rows],
    { enabled: canView && visited.has('PRESTAMOS') }
  );

  // Toast sticky ante error nuevo.
  useEffect(() => {
    if (traslados.status === 'error') showErrorToast(toast, traslados.error, 'Error al cargar traslados');
  }, [traslados.status, traslados.error]);
  useEffect(() => {
    if (bajas.status === 'error') showErrorToast(toast, bajas.error, 'Error al cargar bajas');
  }, [bajas.status, bajas.error]);
  useEffect(() => {
    if (prestamos.status === 'error') showErrorToast(toast, prestamos.error, 'Error al cargar préstamos');
  }, [prestamos.status, prestamos.error]);

  const handleTabChange = useCallback((tab: MovementTab) => {
    setActiveTab(tab);
    setVisited((prev) => (prev.has(tab) ? prev : new Set(prev).add(tab)));
  }, []);

  const updateFilters = (tab: MovementTab, next: TabFilters) => {
    setFilters((prev) => ({ ...prev, [tab]: next }));
    setPaging((prev) => ({ ...prev, [tab]: { ...prev[tab], first: 0 } }));
  };

  const reloadVisited = () => {
    if (visited.has('TRASLADOS')) traslados.reload();
    if (visited.has('BAJAS')) bajas.reload();
    if (visited.has('PRESTAMOS')) prestamos.reload();
  };

  const defaultTipoForTab: TipoMovimiento =
    activeTab === 'BAJAS' && rol === 'RESPONSABLE_LAB'
      ? 'BAJA'
      : activeTab === 'PRESTAMOS'
        ? 'PRESTAMO'
        : 'TRASLADO';

  const handleCreated = (res: RegistrarMovimientoResult) => {
    setRequestOpen(false);
    if (res.tipo === 'TRASLADO') {
      showSuccessToast(toast, 'Traslado solicitado', `${res.traslado.codigo_solicitud} · ${res.traslado.activo.codigo_institucional}`);
      handleTabChange('TRASLADOS');
      traslados.reload();
    } else if (res.tipo === 'BAJA') {
      showSuccessToast(toast, 'Expediente de baja iniciado', `${res.baja.codigo_expediente} · ${res.baja.activo.codigo_institucional}`);
      handleTabChange('BAJAS');
      bajas.reload();
    } else {
      showSuccessToast(toast, 'Préstamo registrado', `${res.prestamo.codigo_prestamo} · ${res.prestamo.activo.codigo_institucional}`);
      handleTabChange('PRESTAMOS');
      prestamos.reload();
    }
  };

  const header = (
    <OpsPageHeader
      crumbs={[{ label: 'Activos', href: '/activos' }, { label: 'Movimientos' }]}
      title="Traslados, bajas patrimoniales y préstamos"
      subtitle="Control de custodia inter-laboratorios, bajas en tres etapas y préstamos externos."
      trace="SCR-013 · RF-042 (R2) · RF-043 (R2) · RF-048 (R3)"
      actions={
        canCreate ? (
          <Button
            type="button"
            label="Registrar movimiento"
            icon={<Plus aria-hidden="true" className="mr-2 h-4 w-4" />}
            onClick={() => setRequestOpen(true)}
            className="w-full md:w-auto"
          />
        ) : undefined
      }
    />
  );

  if (!session) {
    return (
      <PageShell>
        {header}
        <TableSkeleton rows={6} columns={6} label="Cargando movimientos patrimoniales" />
      </PageShell>
    );
  }

  if (!canView) {
    return (
      <PageShell>
        {header}
        <Message
          severity="error"
          className="w-full justify-start"
          content={
            <div role="alert" className="flex items-start gap-3">
              <ShieldX className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Acceso restringido (403)</p>
                <p className="text-sm">
                  La gestión de movimientos patrimoniales está habilitada para ADMIN, RESPONSABLE_LAB y TECNICO (dictamen). Su rol actual es {session.rol}.
                </p>
              </div>
            </div>
          }
        />
      </PageShell>
    );
  }

  const renderTabPanel = (tab: MovementTab) => {
    const f = filters[tab];
    const filtered = hasActiveFilters(f);

    if (tab === 'TRASLADOS') {
      const loadingFirst = traslados.status === 'loading' && !traslados.data;
      return (
        <div className="flex flex-col gap-4">
          <ReleaseNote release="R2">
            Traslados patrimoniales RF-042: entre facultades distintas requieren aprobación de ADMIN (INV-TRA-01); dentro de la misma facultad pasan directo a recepción.
          </ReleaseNote>
          <MovementFilterBar
            filters={f}
            onChange={(next) => updateFilters('TRASLADOS', next)}
            estadoOptions={TRASLADO_ESTADOS}
            searchPlaceholder="Buscar por código de solicitud, activo, sala o motivo"
          />
          {traslados.status === 'error' && !traslados.data ? (
            <ErrorPanel error={traslados.error} onRetry={traslados.reload} title="No se pudieron cargar los traslados" />
          ) : loadingFirst ? (
            <TableSkeleton rows={6} columns={6} label="Cargando traslados" />
          ) : traslados.data && traslados.data.total === 0 ? (
            filtered ? (
              <EmptyPanel
                variant="no-results"
                title="Sin resultados para los filtros aplicados"
                description="Pruebe con otro código o quite el filtro de estado."
                action={<Button type="button" text label="Limpiar filtros" onClick={() => updateFilters('TRASLADOS', EMPTY_FILTERS)} className="min-h-[44px]" />}
              />
            ) : (
              <EmptyPanel
                variant="first-use"
                title="No hay movimientos pendientes de autorización"
                description="Aún no se registran solicitudes de traslado en su ámbito."
                action={
                  canCreate ? (
                    <Button type="button" outlined label="Registrar movimiento" icon={<Plus aria-hidden="true" className="mr-2 h-4 w-4" />} onClick={() => setRequestOpen(true)} className="min-h-[44px]" />
                  ) : undefined
                }
              />
            )
          ) : traslados.data ? (
            <>
              {traslados.status === 'error' ? <ErrorPanel error={traslados.error} onRetry={traslados.reload} title="No se pudo actualizar la lista" /> : null}
              <TrasladosTable
                page={traslados.data}
                rows={paging.TRASLADOS.rows}
                onPage={(first, rows) => setPaging((p) => ({ ...p, TRASLADOS: { first, rows } }))}
                loading={traslados.isFetching}
                rol={session.rol}
                labSesion={alcance.laboratorio_id}
                activeId={lastOpenedId}
                downloadingId={downloadingId}
                onAction={async (t, action) => {
                  setLastOpenedId(t.id);
                  if (action === 'PAPELETA') {
                    setDownloadingId(t.id);
                    try {
                      const file = await assetsOpsAdapter.descargarPapeleta(t.id);
                      downloadBlob(file.blob, file.nombre_archivo);
                      showSuccessToast(toast, 'Papeleta PDF generada', file.nombre_archivo);
                    } catch (error) {
                      showErrorToast(toast, error, 'No se pudo descargar la papeleta');
                    } finally {
                      setDownloadingId(null);
                    }
                    return;
                  }
                  setActionTarget({ kind: action, traslado: t });
                }}
              />
            </>
          ) : null}
        </div>
      );
    }

    if (tab === 'BAJAS') {
      const loadingFirst = bajas.status === 'loading' && !bajas.data;
      return (
        <div className="flex flex-col gap-4">
          <ReleaseNote release="R2">
            Bajas patrimoniales RF-043: flujo inmutable en 3 etapas (Solicitud RESPONSABLE_LAB → Dictamen TECNICO → Autorización definitiva ADMIN).
          </ReleaseNote>
          <MovementFilterBar
            filters={f}
            onChange={(next) => updateFilters('BAJAS', next)}
            estadoOptions={BAJA_ESTADOS}
            searchPlaceholder="Buscar por expediente, código de activo, sala o motivo"
          />
          {bajas.status === 'error' && !bajas.data ? (
            <ErrorPanel error={bajas.error} onRetry={bajas.reload} title="No se pudieron cargar los expedientes de baja" />
          ) : loadingFirst ? (
            <TableSkeleton rows={6} columns={6} label="Cargando expedientes de baja" />
          ) : bajas.data && bajas.data.total === 0 ? (
            filtered ? (
              <EmptyPanel
                variant="no-results"
                title="Sin resultados para los filtros aplicados"
                action={<Button type="button" text label="Limpiar filtros" onClick={() => updateFilters('BAJAS', EMPTY_FILTERS)} className="min-h-[44px]" />}
              />
            ) : (
              <EmptyPanel
                variant="first-use"
                title="No hay expedientes de baja registrados"
                description="Solo el RESPONSABLE_LAB puede iniciar un expediente de baja para un bien activo."
              />
            )
          ) : bajas.data ? (
            <>
              {bajas.status === 'error' ? <ErrorPanel error={bajas.error} onRetry={bajas.reload} title="No se pudo actualizar la lista" /> : null}
              <BajasTable
                page={bajas.data}
                rows={paging.BAJAS.rows}
                onPage={(first, rows) => setPaging((p) => ({ ...p, BAJAS: { first, rows } }))}
                loading={bajas.isFetching}
                rol={session.rol}
                activeId={lastOpenedId}
                onAction={(b, action) => {
                  setLastOpenedId(b.id);
                  setActionTarget({ kind: action, baja: b });
                }}
              />
            </>
          ) : null}
        </div>
      );
    }

    const loadingFirst = prestamos.status === 'loading' && !prestamos.data;
    return (
      <div className="flex flex-col gap-4">
        <ReleaseNote release="R3">
          Préstamos externos RF-048: alcance diferido a Release 3 (decisión P-09). Solo admite activos en condición OPERATIVO y disponibilidad DISPONIBLE.
        </ReleaseNote>
        <MovementFilterBar
          filters={f}
          onChange={(next) => updateFilters('PRESTAMOS', next)}
          estadoOptions={PRESTAMO_ESTADOS}
          searchPlaceholder="Buscar por código de préstamo, activo o prestatario"
        />
        {prestamos.status === 'error' && !prestamos.data ? (
          <ErrorPanel error={prestamos.error} onRetry={prestamos.reload} title="No se pudieron cargar los préstamos" />
        ) : loadingFirst ? (
          <TableSkeleton rows={6} columns={6} label="Cargando préstamos" />
        ) : prestamos.data && prestamos.data.total === 0 ? (
          filtered ? (
            <EmptyPanel
              variant="no-results"
              title="Sin resultados para los filtros aplicados"
              action={<Button type="button" text label="Limpiar filtros" onClick={() => updateFilters('PRESTAMOS', EMPTY_FILTERS)} className="min-h-[44px]" />}
            />
          ) : (
            <EmptyPanel
              variant="first-use"
              title="No hay préstamos externos registrados"
              description="Registre un préstamo cuando un equipo operativo salga temporalmente de su laboratorio."
            />
          )
        ) : prestamos.data ? (
          <>
            {prestamos.status === 'error' ? <ErrorPanel error={prestamos.error} onRetry={prestamos.reload} title="No se pudo actualizar la lista" /> : null}
            <PrestamosTable
              page={prestamos.data}
              rows={paging.PRESTAMOS.rows}
              onPage={(first, rows) => setPaging((p) => ({ ...p, PRESTAMOS: { first, rows } }))}
              loading={prestamos.isFetching}
              rol={session.rol}
              labSesion={alcance.laboratorio_id}
              activeId={lastOpenedId}
              onAction={(p) => {
                setLastOpenedId(p.id);
                setActionTarget({ kind: 'DEVOLUCION', prestamo: p });
              }}
            />
          </>
        ) : null}
      </div>
    );
  };

  return (
    <PageShell>
      <Toast ref={toast} position="top-right" aria-live="polite" />
      <ConfirmDialog className="w-[95vw] max-w-[480px]" />
      {header}

      <Message
        severity="info"
        className="w-full justify-start"
        text="Historial inmutable de movimientos patrimoniales: los registros no se editan ni eliminan; las acciones solo hacen avanzar el ciclo de estados."
      />

      <MovementTypeTabs active={activeTab} onChange={handleTabChange} renderPanel={renderTabPanel} />

      {canCreate ? (
        <MovementRequestDialog
          visible={requestOpen}
          onHide={() => setRequestOpen(false)}
          rol={session.rol}
          laboratorios={labs.data ?? []}
          defaultTipo={defaultTipoForTab}
          onRegistered={handleCreated}
        />
      ) : null}

      <ApprovalAndDictamenDialog
        target={actionTarget}
        onHide={() => setActionTarget(null)}
        toast={toast}
        onCompleted={(summary, detail) => {
          setActionTarget(null);
          showSuccessToast(toast, summary, detail);
          reloadVisited();
        }}
      />
    </PageShell>
  );
}
