'use client';

/**
 * SCR-016 `/laboratorios/[id]/estaciones` — Estaciones de trabajo y telemetría
 * (RF-056 MVP · RF-053 R3 · CU-ACT-56, CU-ACT-53).
 * Roles: ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO (lectura);
 * comandos remotos: ADMIN, TECNICO, RESPONSABLE_LAB; configuración R3: ADMIN, RESPONSABLE_LAB.
 *
 * CMP-001 PageHeader & LabSelector   → OpsPageHeader + Dropdown(filter) + «Actualizar telemetría» + polling 30 s
 * CMP-002 RoomTelemetryKpiStrip      → WorkstationsGrid.tsx (RoomTelemetryKpiStrip)
 * CMP-003 WorkstationsGrid           → WorkstationsGrid.tsx (DataView)
 * CMP-004 StationTelemetryDrawer     → StationTelemetryDrawer.tsx (Sidebar + Knob)
 * CMP-005 StationComponentsDialog    → StationComponentsDialog.tsx (R3)
 * CMP-006 Skeleton & Feedback        → skeletons, EmptyPanel, ErrorPanel + Toast sticky
 */
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import { RefreshCw } from 'lucide-react';
import { workstationsTelemetryAdapter } from '../adapters/workstations-telemetry.adapter';
import { isAdapterError } from '../adapters/adapter-core';
import type { EstadoEstacion, TelemetriaEstacionDTO } from '../adapters/workstations-telemetry.types';
import { EmptyPanel, ErrorPanel, OpsPageHeader, ReleaseNote, showErrorToast, showSuccessToast } from '../ops-shared/components';
import { useAsyncQuery, useIsMobile, useOpsSession, type AsyncQuery } from '../ops-shared/hooks';
import { KpiStripSkeleton, RoomTelemetryKpiStrip, WorkstationsGrid, WorkstationsGridSkeleton } from './WorkstationsGrid';
import { StationTelemetryDrawer } from './StationTelemetryDrawer';
import { StationComponentsDialog } from './StationComponentsDialog';
import { ESTADO_LABEL, POLLING_MS, usePolling } from './workstation-visuals';

const timeFmt = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** Toast sticky solo cuando una consulta pasa a error (no en cada ciclo de polling). */
function useErrorTransitionToast(toast: React.RefObject<Toast | null>, query: Pick<AsyncQuery<unknown>, 'status' | 'error'>) {
  const prev = useRef(query.status);
  useEffect(() => {
    if (query.status === 'error' && prev.current !== 'error') showErrorToast(toast, query.error);
    prev.current = query.status;
  }, [toast, query.status, query.error]);
}

const ESTADO_FILTER_OPTIONS = (['EN_LINEA', 'APAGADA', 'ALERTA'] as const).map((value) => ({ value, label: ESTADO_LABEL[value] }));

export function WorkstationsScreen({ laboratorioId }: { laboratorioId: string }) {
  const router = useRouter();
  const toast = useRef<Toast>(null);
  const session = useOpsSession();
  const isMobile = useIsMobile();
  const labSelectId = useId();
  const estadoSelectId = useId();
  const rol = session?.rol;
  const canCommand = rol === 'ADMIN' || rol === 'TECNICO' || rol === 'RESPONSABLE_LAB';
  const canConfigure = rol === 'ADMIN' || rol === 'RESPONSABLE_LAB';

  const labs = useAsyncQuery((signal) => workstationsTelemetryAdapter.listarLaboratorios(signal), [], { enabled: session !== null });
  const [tick, setTick] = useState(0);
  const sala = useAsyncQuery((signal) => workstationsTelemetryAdapter.obtenerEstaciones(laboratorioId, signal), [laboratorioId, tick], {
    enabled: session !== null
  });
  const isNotFound = sala.status === 'error' && isAdapterError(sala.error) && sala.error.status === 404;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const telemetria = useAsyncQuery(
    (signal) => workstationsTelemetryAdapter.obtenerTelemetria(selectedId as string, signal),
    [selectedId, tick],
    { enabled: selectedId !== null }
  );
  const [configTarget, setConfigTarget] = useState<TelemetriaEstacionDTO | null>(null);
  const [estadoFilter, setEstadoFilter] = useState<EstadoEstacion | null>(null);

  const refresh = useCallback(() => setTick((t) => t + 1), []);
  usePolling(refresh, POLLING_MS, session !== null && !isNotFound && configTarget === null);

  useErrorTransitionToast(toast, sala);

  // Foco de retorno al cerrar el Drawer (sin perder la posición de scroll).
  const tiles = useRef(new Map<string, HTMLButtonElement>());
  const registerTile = useCallback((puestoId: string, el: HTMLButtonElement | null) => {
    if (el) tiles.current.set(puestoId, el);
    else tiles.current.delete(puestoId);
  }, []);
  const closeDrawer = useCallback(() => {
    const id = selectedId;
    setSelectedId(null);
    if (id) {
      window.setTimeout(() => tiles.current.get(id)?.focus({ preventScroll: true }), 0);
    }
  }, [selectedId]);

  // Cambio de sala: navegar sin recargar, preservando `?rol=` / `?simular=`.
  const goToLab = (id: string | null) => {
    if (!id || id === laboratorioId) return;
    setSelectedId(null);
    router.push(`/laboratorios/${encodeURIComponent(id)}/estaciones${window.location.search}`);
  };

  const data = sala.data && sala.data.laboratorio.id === laboratorioId ? sala.data : undefined;
  const lab = data?.laboratorio ?? labs.data?.find((l) => l.id === laboratorioId);
  const estaciones = data ? (estadoFilter ? data.estaciones.filter((e) => e.estado === estadoFilter) : data.estaciones) : [];
  const loadingFirst = session === null || (sala.status === 'loading' && !data);

  const labOptions = (labs.data ?? []).map((l) => ({ value: l.id, label: `${l.codigo_sala} — ${l.nombre_lab}` }));

  return (
    <div className="flex flex-col gap-6">
      <Toast ref={toast} position="top-right" />
      <OpsPageHeader
        crumbs={[
          { label: 'Laboratorios', href: '/laboratorios' },
          { label: lab?.codigo_sala ?? 'Sala' },
          { label: 'Estaciones' }
        ]}
        title={lab ? `Estaciones de ${lab.codigo_sala}` : 'Estaciones de trabajo y telemetría'}
        subtitle={lab ? lab.nombre_lab : 'Monitoreo de computadoras por puesto de trabajo'}
        trace="SCR-016 · RF-056 · RF-053 · CU-ACT-56 · CU-ACT-53"
        actions={
          <Button
            type="button"
            label="Actualizar telemetría"
            icon={<RefreshCw aria-hidden="true" className="mr-2 h-4 w-4" />}
            onClick={refresh}
            loading={sala.isFetching && !loadingFirst}
            disabled={loadingFirst || isNotFound}
            className="w-full md:w-auto"
          />
        }
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
        <div className="flex flex-col gap-1.5 md:col-span-6">
          <label htmlFor={labSelectId} className="text-sm font-medium text-gray-800">
            Sala
          </label>
          <Dropdown
            inputId={labSelectId}
            value={labs.data?.some((l) => l.id === laboratorioId) ? laboratorioId : null}
            options={labOptions}
            onChange={(e) => goToLab(e.value as string | null)}
            filter
            filterBy="label"
            filterPlaceholder="Buscar sala"
            emptyFilterMessage="Ninguna sala coincide"
            placeholder={labs.status === 'loading' ? 'Cargando salas…' : 'Seleccione una sala'}
            disabled={labs.status !== 'success'}
            className="min-h-[44px] w-full [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm"
            panelClassName="max-w-[95vw]"
          />
        </div>
        <div className="flex flex-col gap-1.5 md:col-span-3">
          <label htmlFor={estadoSelectId} className="text-sm font-medium text-gray-800">
            Estado de la estación
          </label>
          <Dropdown
            inputId={estadoSelectId}
            value={estadoFilter}
            options={ESTADO_FILTER_OPTIONS}
            onChange={(e) => setEstadoFilter((e.value as EstadoEstacion | null) ?? null)}
            placeholder="Todos los estados"
            showClear
            disabled={!data}
            className="min-h-[44px] w-full [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm"
          />
        </div>
        <p className="text-xs text-gray-600 md:col-span-3 md:text-right" aria-live="polite">
          {data ? (
            <>
              Actualizado a las <span className="tabular-nums">{timeFmt.format(new Date(data.generado_en))}</span>
              <span className="block">Sincronización automática cada 30 s (en pausa con la pestaña oculta).</span>
            </>
          ) : null}
        </p>
      </div>

      {isNotFound ? (
        <div className="flex flex-col gap-3">
          <ErrorPanel error={sala.error} onRetry={sala.reload} title="Laboratorio no encontrado (404)" />
          <Link href="/laboratorios" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-link underline underline-offset-4 hover:text-link-hover">
            Volver al directorio de laboratorios
          </Link>
        </div>
      ) : sala.status === 'error' && !data ? (
        <ErrorPanel error={sala.error} onRetry={sala.reload} title="No se pudo conectar con el servicio de telemetría" />
      ) : loadingFirst ? (
        <>
          <KpiStripSkeleton />
          <WorkstationsGridSkeleton />
        </>
      ) : data ? (
        <>
          {sala.status === 'error' ? (
            <Message severity="warn" text="No se pudo sincronizar la telemetría; se muestran los últimos datos recibidos." className="w-full justify-start" />
          ) : null}
          {data.resumen.total_puestos === 0 ? (
            <EmptyPanel
              variant="first-use"
              title="No hay estaciones de cómputo configuradas en esta sala"
              description="Cuando se registren puestos de trabajo con equipo y el agente local envíe telemetría, aparecerán aquí."
            />
          ) : (
            <>
              <RoomTelemetryKpiStrip resumen={data.resumen} />
              {data.resumen.alertas_disco > 0 ? (
                <Message
                  severity="error"
                  className="w-full justify-start"
                  text={`${data.resumen.alertas_disco} ${data.resumen.alertas_disco === 1 ? 'estación reporta' : 'estaciones reportan'} menos de 10 % de espacio libre en disco.`}
                />
              ) : null}
              {estaciones.length === 0 ? (
                <EmptyPanel
                  variant="no-results"
                  title="Ninguna estación coincide con el estado seleccionado"
                  action={<Button type="button" label="Mostrar todas" outlined className="min-h-[44px]" onClick={() => setEstadoFilter(null)} />}
                />
              ) : (
                <WorkstationsGrid estaciones={estaciones} selectedId={selectedId} registerTile={registerTile} onOpen={setSelectedId} />
              )}
            </>
          )}
        </>
      ) : null}

      {canConfigure ? (
        <ReleaseNote release="R3">La configuración de estaciones y componentes por puesto (RF-053) se habilita en el Release 3.</ReleaseNote>
      ) : null}

      <StationTelemetryDrawer
        visible={selectedId !== null}
        puestoId={selectedId}
        codigoSala={lab?.codigo_sala ?? ''}
        query={telemetria}
        isMobile={isMobile}
        canCommand={canCommand}
        canConfigure={canConfigure}
        toast={toast}
        onHide={closeDrawer}
        onConfigure={setConfigTarget}
      />

      {canConfigure ? (
        <StationComponentsDialog
          visible={configTarget !== null}
          laboratorioId={laboratorioId}
          estacion={configTarget}
          toast={toast}
          onHide={() => setConfigTarget(null)}
          onSaved={(dto) => {
            setConfigTarget(null);
            showSuccessToast(toast, 'Puesto configurado', `${dto.codigo_puesto} · ${dto.condicion === 'HABILITADO' ? 'habilitado' : 'inhabilitado'}`);
            refresh();
          }}
        />
      ) : null}
    </div>
  );
}
