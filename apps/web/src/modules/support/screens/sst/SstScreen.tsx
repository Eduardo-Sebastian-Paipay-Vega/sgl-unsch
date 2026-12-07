'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { TabPanel, TabView } from 'primereact/tabview';
import { DataView } from 'primereact/dataview';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Tag } from 'primereact/tag';
import { Toast } from 'primereact/toast';
import {
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X
} from 'lucide-react';
import {
  SUPPORT_LABS,
  obtenerSesionSupport
} from '../../adapters/support-core';
import {
  supportSstLoansAdapter,
  type DispositivoSstDTO,
  type EstadoOperativoSst,
  type HojaMsdsDTO,
  type TipoDispositivoSst,
  type VerificacionEppDTO
} from '../../adapters/support-sst-loans.adapter';
import {
  SstEstadoTag,
  SupportCardsSkeleton,
  SupportEmptyPanel,
  SupportErrorPanel,
  SupportPageHeader,
  SupportTableSkeleton,
  formatDatePE,
  formatDateTimePE,
  useDebouncedValue,
  useOpenRowHighlight
} from '../../shared/support-ui';
import { SgaPictogramBadge } from './SgaPictogramBadge';
import {
  InspeccionDispositivoDialog,
  MsdsDetailDrawer,
  VerificacionEppDialog
} from './SstDialogs';
import { PageShell } from '@/shared/components/layout/PageShell';

type SstTabKey = 'msds' | 'epp' | 'dispositivos';
const TAB_ORDER: SstTabKey[] = ['msds', 'epp', 'dispositivos'];

const TIPO_DISPOSITIVO_OPTIONS: Array<{ label: string; value: TipoDispositivoSst }> = [
  { label: 'Extintor', value: 'EXTINTOR' },
  { label: 'Ducha de emergencia', value: 'DUCHA_EMERGENCIA' },
  { label: 'Lavaojos', value: 'LAVAOJOS' },
  { label: 'Botiquín', value: 'BOTIQUIN' },
  { label: 'Detector de humo', value: 'DETECTOR_HUMO' },
  { label: 'Alarma', value: 'ALARMA' }
];

const TIPO_DISPOSITIVO_LABEL: Record<TipoDispositivoSst, string> = {
  EXTINTOR: 'Extintor',
  DUCHA_EMERGENCIA: 'Ducha de emergencia',
  LAVAOJOS: 'Lavaojos',
  BOTIQUIN: 'Botiquín',
  DETECTOR_HUMO: 'Detector de humo',
  ALARMA: 'Alarma'
};

const ESTADO_SST_OPTIONS: Array<{ label: string; value: EstadoOperativoSst }> = [
  { label: 'Vigente', value: 'VIGENTE' },
  { label: 'Observado', value: 'OBSERVADO' },
  { label: 'Vencido', value: 'VENCIDO' }
];

/**
 * SCR-020 (`/sst`):
 * Gestión de Hojas MSDS (RF-080), Verificación de EPP (RF-080) e
 * Inspecciones de Dispositivos SST (RF-082).
 */
export function SstScreen() {
  const toastRef = useRef<Toast | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const session = useMemo(() => obtenerSesionSupport('RESPONSABLE_LAB'), []);
  const isReadOnlyFaculty = session.rol === 'RESPONSABLE_FACULTAD';

  /* --- Sincronización bidireccional ?tab=msds|epp|dispositivos --- */
  const rawTab = searchParams.get('tab') as SstTabKey | null;
  const activeIndex = useMemo(() => {
    const idx = rawTab ? TAB_ORDER.indexOf(rawTab) : -1;
    return idx >= 0 ? idx : 0;
  }, [rawTab]);

  const handleTabChange = (index: number) => {
    const nextTab = TAB_ORDER[index] ?? 'msds';
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set('tab', nextTab);
    router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
  };

  /* ==================== TAB 1: MSDS ==================== */
  const [msdsSearch, setMsdsSearch] = useState('');
  const debouncedMsdsSearch = useDebouncedValue(msdsSearch, 300);
  const [msdsList, setMsdsList] = useState<HojaMsdsDTO[]>([]);
  const [msdsLoading, setMsdsLoading] = useState(true);
  const [msdsError, setMsdsError] = useState<unknown>(null);
  const [selectedMsds, setSelectedMsds] = useState<HojaMsdsDTO | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadMsds = useCallback(async (signal?: AbortSignal) => {
    setMsdsLoading(true);
    setMsdsError(null);
    try {
      const data = await supportSstLoansAdapter.listarMsds(debouncedMsdsSearch, signal);
      setMsdsList(data);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      setMsdsError(err);
    } finally {
      setMsdsLoading(false);
    }
  }, [debouncedMsdsSearch]);

  useEffect(() => {
    if (activeIndex !== 0) return;
    const ctrl = new AbortController();
    void loadMsds(ctrl.signal);
    return () => ctrl.abort();
  }, [activeIndex, loadMsds]);

  /* ==================== TAB 2: Verificación EPP ==================== */
  const [eppList, setEppList] = useState<VerificacionEppDTO[]>([]);
  const [eppLoading, setEppLoading] = useState(true);
  const [eppError, setEppError] = useState<unknown>(null);
  const [eppDialogOpen, setEppDialogOpen] = useState(false);

  const loadEpp = useCallback(async (signal?: AbortSignal) => {
    setEppLoading(true);
    setEppError(null);
    try {
      const data = await supportSstLoansAdapter.listarVerificacionesEpp(signal);
      setEppList(data);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      setEppError(err);
    } finally {
      setEppLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeIndex !== 1) return;
    const ctrl = new AbortController();
    void loadEpp(ctrl.signal);
    return () => ctrl.abort();
  }, [activeIndex, loadEpp]);

  /* ==================== TAB 3: Dispositivos e Inspecciones SST ==================== */
  const [filterLabId, setFilterLabId] = useState<string | null>(null);
  const [filterTipo, setFilterTipo] = useState<TipoDispositivoSst | null>(null);
  const [filterEstado, setFilterEstado] = useState<EstadoOperativoSst | null>(null);
  const [dispositivos, setDispositivos] = useState<DispositivoSstDTO[]>([]);
  const [dispLoading, setDispLoading] = useState(true);
  const [dispError, setDispError] = useState<unknown>(null);
  const [selectedDisp, setSelectedDisp] = useState<DispositivoSstDTO | null>(null);
  const [inspeccionOpen, setInspeccionOpen] = useState(false);
  const { setActiveRowId, rowClassName } = useOpenRowHighlight();

  const loadDispositivos = useCallback(async (signal?: AbortSignal) => {
    setDispLoading(true);
    setDispError(null);
    try {
      const data = await supportSstLoansAdapter.listarDispositivosSst(
        {
          laboratorioId: filterLabId,
          tipo: filterTipo,
          estado: filterEstado
        },
        signal
      );
      setDispositivos(data);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      setDispError(err);
    } finally {
      setDispLoading(false);
    }
  }, [filterLabId, filterTipo, filterEstado]);

  useEffect(() => {
    if (activeIndex !== 2) return;
    const ctrl = new AbortController();
    void loadDispositivos(ctrl.signal);
    return () => ctrl.abort();
  }, [activeIndex, loadDispositivos]);

  /* ==================== Render helpers ==================== */

  const renderMsdsCard = (msds: HojaMsdsDTO) => (
    <Card
      key={msds.id}
      className="flex h-full flex-col border border-gray-200 shadow-card transition hover:shadow-elevated"
      pt={{
        body: { className: 'flex h-full flex-col justify-between p-4 gap-3' },
        content: { className: 'p-0 flex flex-col gap-3' }
      }}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-brand-primary">
            {msds.codigoSustancia} · {msds.formulaQuimica}
          </span>
          <Tag
            severity={msds.vigente ? 'success' : 'secondary'}
            value={msds.vigente ? 'Vigente' : 'Histórico'}
          />
        </div>
        <h3 className="font-heading text-base font-bold text-gray-900">
          {msds.nombreSustancia}
        </h3>
        <div className="flex flex-col gap-1.5">
          {msds.pictogramasSga.map((pic) => (
            <SgaPictogramBadge
              key={pic.codigo}
              pictograma={pic}
              showDescription={false}
            />
          ))}
        </div>
        <p className="text-xs text-gray-600">
          EPP obligatorio: <strong className="text-gray-800">{msds.eppObligatorio.length}</strong> elementos
        </p>
      </div>

      <Button
        type="button"
        label="Ver ficha e instrucciones"
        icon={<FileText className="mr-2 h-4 w-4" aria-hidden="true" />}
        outlined
        onClick={() => {
          setSelectedMsds(msds);
          setDrawerOpen(true);
        }}
        className="mt-2 min-h-[44px] w-full"
      />
    </Card>
  );

  return (
    <PageShell>
      <Toast ref={toastRef} />

      <SupportPageHeader
        crumbs={[{ label: 'Soporte y SST' }, { label: 'Seguridad de Laboratorio (SST)' }]}
        title="Seguridad, Salud en el Trabajo y Hojas MSDS"
        subtitle="Gestión de hojas de seguridad química (SGA), verificación de EPP al ingreso y control de dispositivos SST."
        trace={`Sesión activa: ${session.nombre}`}
      />

      <TabView
        activeIndex={activeIndex}
        onTabChange={(e) => handleTabChange(e.index)}
        renderActiveOnly={true}
        scrollable
      >
        {/* ==================== TAB 1: MSDS ==================== */}
        <TabPanel
          header="Hojas MSDS y Pictogramas SGA"
          leftIcon={<FlaskConical className="mr-2 h-4 w-4" aria-hidden="true" />}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <label htmlFor="msds-search-input" className="sr-only">
                  Buscar sustancia química o código MSDS
                </label>
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                  <Search className="h-4 w-4" aria-hidden="true" />
                </span>
                <InputText
                  id="msds-search-input"
                  value={msdsSearch}
                  onChange={(e) => setMsdsSearch(e.target.value)}
                  placeholder="Buscar por sustancia, código o fórmula (ej. H2SO4)..."
                  className="w-full min-h-[44px] pl-9 pr-9 text-base md:text-sm"
                />
                {msdsSearch ? (
                  <button
                    type="button"
                    aria-label="Limpiar búsqueda MSDS"
                    onClick={() => setMsdsSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-gray-500 hover:text-gray-900"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <span className="text-xs text-gray-600 tabular-nums">
                {msdsList.length} {msdsList.length === 1 ? 'hoja registrada' : 'hojas registradas'}
              </span>
            </div>

            {msdsLoading ? (
              <SupportCardsSkeleton count={4} />
            ) : msdsError ? (
              <SupportErrorPanel
                error={msdsError}
                onRetry={() => void loadMsds()}
                title="Error al cargar el catálogo MSDS"
              />
            ) : msdsList.length === 0 ? (
              <SupportEmptyPanel
                variant={debouncedMsdsSearch ? 'no-results' : 'first-use'}
                title={
                  debouncedMsdsSearch
                    ? 'Sin coincidencias de sustancias químicas'
                    : 'No hay hojas MSDS registradas'
                }
                description={
                  debouncedMsdsSearch
                    ? `No se encontraron fichas para "${debouncedMsdsSearch}". Pruebe con otro código o nombre.`
                    : 'El catálogo de hojas de seguridad química aún no tiene registros cargados.'
                }
                action={
                  debouncedMsdsSearch ? (
                    <Button
                      type="button"
                      label="Limpiar búsqueda"
                      outlined
                      onClick={() => setMsdsSearch('')}
                      className="min-h-[44px]"
                    />
                  ) : undefined
                }
              />
            ) : (
              <DataView
                value={msdsList}
                listTemplate={(items: HojaMsdsDTO[]) => (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {items.map((item) => renderMsdsCard(item))}
                  </div>
                )}
              />
            )}
          </div>
        </TabPanel>

        {/* ==================== TAB 2: Verificación EPP ==================== */}
        <TabPanel
          header="Verificación de EPP"
          leftIcon={<ShieldCheck className="mr-2 h-4 w-4" aria-hidden="true" />}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 rounded-brand border border-gray-200 bg-accent-ivory p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-gray-700">
                Bitácora inmutable (<em>append-only</em>) de verificación de Equipos de Protección
                Personal previa al ingreso a práctica de laboratorio.
              </p>
              {!isReadOnlyFaculty ? (
                <Button
                  type="button"
                  label="+ Verificar EPP"
                  icon={<Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />}
                  onClick={() => setEppDialogOpen(true)}
                  className="min-h-[44px] shrink-0"
                />
              ) : null}
            </div>

            {eppLoading ? (
              <SupportTableSkeleton rows={5} columns={6} label="Cargando verificaciones EPP" />
            ) : eppError ? (
              <SupportErrorPanel
                error={eppError}
                onRetry={() => void loadEpp()}
                title="Error al cargar verificaciones de EPP"
              />
            ) : eppList.length === 0 ? (
              <SupportEmptyPanel
                variant="first-use"
                title="Sin verificaciones de EPP registradas"
                description="Registre la primera verificación de EPP al inicio de la sesión de laboratorio."
                action={
                  !isReadOnlyFaculty ? (
                    <Button
                      type="button"
                      label="+ Verificar EPP"
                      onClick={() => setEppDialogOpen(true)}
                      className="min-h-[44px]"
                    />
                  ) : undefined
                }
              />
            ) : (
              <div className="flex h-[520px] flex-col overflow-hidden rounded-brand border border-gray-200 bg-card">
                <DataTable
                  value={eppList}
                  dataKey="id"
                  scrollable
                  scrollHeight="flex"
                  stripedRows
                  size="small"
                  emptyMessage="Sin registros de verificación EPP."
                >
                  <Column
                    header="Fecha y hora"
                    style={{ minWidth: '10rem' }}
                    body={(row: VerificacionEppDTO) => (
                      <span className="text-xs text-gray-700 tabular-nums">
                        {formatDateTimePE(row.registradoEn)}
                      </span>
                    )}
                  />
                  <Column
                    header="Laboratorio"
                    style={{ minWidth: '13rem' }}
                    body={(row: VerificacionEppDTO) => (
                      <div className="flex flex-col">
                        <span className="font-mono text-xs font-semibold text-brand-primary">
                          {row.laboratorioCodigo}
                        </span>
                        <span className="text-xs text-gray-600">{row.laboratorioNombre}</span>
                      </div>
                    )}
                  />
                  <Column
                    field="sesionReferencia"
                    header="Sesión / Práctica"
                    style={{ minWidth: '14rem' }}
                  />
                  <Column
                    header="EPP exigido"
                    style={{ minWidth: '14rem' }}
                    body={(row: VerificacionEppDTO) => (
                      <div className="flex flex-wrap gap-1">
                        {row.eppExigido.map((item) => (
                          <span
                            key={item}
                            className="rounded bg-gray-100 px-2 py-0.5 text-[11px] text-gray-800"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    )}
                  />
                  <Column
                    header="Conformidad"
                    style={{ minWidth: '10rem' }}
                    body={(row: VerificacionEppDTO) => (
                      <Tag
                        severity={row.conformidadTotal ? 'success' : 'warning'}
                        value={
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                            {row.conformidadTotal ? (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{row.conformidadTotal ? 'Conforme' : 'Con observación'}</span>
                          </span>
                        }
                      />
                    )}
                  />
                  <Column
                    header="Responsable / Obs."
                    style={{ minWidth: '15rem' }}
                    body={(row: VerificacionEppDTO) => (
                      <div className="flex flex-col gap-0.5 text-xs">
                        <span className="font-medium text-gray-900">{row.responsableNombre}</span>
                        {row.observaciones ? (
                          <span className="text-gray-600">{row.observaciones}</span>
                        ) : null}
                      </div>
                    )}
                  />
                </DataTable>
              </div>
            )}
          </div>
        </TabPanel>

        {/* ==================== TAB 3: Dispositivos e Inspecciones SST ==================== */}
        <TabPanel
          header="Dispositivos e Inspecciones SST"
          leftIcon={<ClipboardCheck className="mr-2 h-4 w-4" aria-hidden="true" />}
        >
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 rounded-brand border border-gray-200 bg-accent-ivory p-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="sst-filter-lab" className="text-xs font-semibold text-gray-700">
                  Laboratorio
                </label>
                <Dropdown
                  inputId="sst-filter-lab"
                  value={filterLabId}
                  options={SUPPORT_LABS}
                  optionLabel="nombre"
                  optionValue="id"
                  placeholder="Todos los laboratorios"
                  showClear
                  onChange={(e) => setFilterLabId(e.value ?? null)}
                  className="w-full"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="sst-filter-tipo" className="text-xs font-semibold text-gray-700">
                  Tipo de dispositivo
                </label>
                <Dropdown
                  inputId="sst-filter-tipo"
                  value={filterTipo}
                  options={TIPO_DISPOSITIVO_OPTIONS}
                  optionLabel="label"
                  optionValue="value"
                  placeholder="Todos los tipos"
                  showClear
                  onChange={(e) => setFilterTipo(e.value ?? null)}
                  className="w-full"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="sst-filter-estado" className="text-xs font-semibold text-gray-700">
                  Estado operativo
                </label>
                <Dropdown
                  inputId="sst-filter-estado"
                  value={filterEstado}
                  options={ESTADO_SST_OPTIONS}
                  optionLabel="label"
                  optionValue="value"
                  placeholder="Todos los estados"
                  showClear
                  onChange={(e) => setFilterEstado(e.value ?? null)}
                  className="w-full"
                />
              </div>

              <div className="flex items-end">
                <Button
                  type="button"
                  label="Restablecer filtros"
                  icon={<RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />}
                  outlined
                  severity="secondary"
                  disabled={!filterLabId && !filterTipo && !filterEstado}
                  onClick={() => {
                    setFilterLabId(null);
                    setFilterTipo(null);
                    setFilterEstado(null);
                  }}
                  className="min-h-[44px] w-full"
                />
              </div>
            </div>

            {dispLoading ? (
              <SupportTableSkeleton rows={5} columns={7} label="Cargando dispositivos SST" />
            ) : dispError ? (
              <SupportErrorPanel
                error={dispError}
                onRetry={() => void loadDispositivos()}
                title="Error al cargar dispositivos SST"
              />
            ) : dispositivos.length === 0 ? (
              <SupportEmptyPanel
                variant={filterLabId || filterTipo || filterEstado ? 'no-results' : 'first-use'}
                title="No se encontraron dispositivos SST"
                description="Ajuste los filtros seleccionados para visualizar el inventario de seguridad."
              />
            ) : (
              <div className="flex h-[520px] flex-col overflow-hidden rounded-brand border border-gray-200 bg-card">
                <DataTable
                  value={dispositivos}
                  dataKey="id"
                  scrollable
                  scrollHeight="flex"
                  stripedRows
                  size="small"
                  rowClassName={rowClassName}
                  emptyMessage="Sin dispositivos SST."
                >
                  <Column
                    header="Código"
                    style={{ minWidth: '8.5rem' }}
                    body={(row: DispositivoSstDTO) => (
                      <span className="font-mono text-xs font-semibold text-brand-primary">
                        {row.codigoDispositivo}
                      </span>
                    )}
                  />
                  <Column
                    header="Tipo"
                    style={{ minWidth: '10rem' }}
                    body={(row: DispositivoSstDTO) => (
                      <span className="text-sm text-gray-900">
                        {TIPO_DISPOSITIVO_LABEL[row.tipoDispositivo]}
                      </span>
                    )}
                  />
                  <Column
                    header="Laboratorio y ubicación"
                    style={{ minWidth: '15rem' }}
                    body={(row: DispositivoSstDTO) => (
                      <div className="flex flex-col">
                        <span className="font-mono text-xs font-semibold text-gray-800">
                          {row.laboratorioCodigo}
                        </span>
                        <span className="text-xs text-gray-600">{row.ubicacionDetalle}</span>
                      </div>
                    )}
                  />
                  <Column
                    header="Vencimiento carga"
                    style={{ minWidth: '9.5rem' }}
                    body={(row: DispositivoSstDTO) => (
                      <span className="text-xs text-gray-800 tabular-nums">
                        {formatDatePE(row.fechaVencimientoCarga)}
                      </span>
                    )}
                  />
                  <Column
                    header="Estado"
                    style={{ minWidth: '8.5rem' }}
                    body={(row: DispositivoSstDTO) => <SstEstadoTag estado={row.estadoOperativo} />}
                  />
                  <Column
                    header="Última inspección"
                    style={{ minWidth: '10rem' }}
                    body={(row: DispositivoSstDTO) => (
                      <span className="text-xs text-gray-600 tabular-nums">
                        {formatDateTimePE(row.ultimaInspeccionEn)}
                      </span>
                    )}
                  />
                  <Column
                    header="Acción"
                    style={{ minWidth: '9rem' }}
                    body={(row: DispositivoSstDTO) =>
                      !isReadOnlyFaculty ? (
                        <Button
                          type="button"
                          label="Inspeccionar"
                          size="small"
                          outlined
                          onClick={() => {
                            setActiveRowId(row.id);
                            setSelectedDisp(row);
                            setInspeccionOpen(true);
                          }}
                          className="min-h-[44px]"
                        />
                      ) : (
                        <span className="text-xs text-gray-500">Solo lectura</span>
                      )
                    }
                  />
                </DataTable>
              </div>
            )}
          </div>
        </TabPanel>
      </TabView>

      <MsdsDetailDrawer
        msds={selectedMsds}
        visible={drawerOpen}
        onHide={() => setDrawerOpen(false)}
      />

      <VerificacionEppDialog
        visible={eppDialogOpen}
        onHide={() => setEppDialogOpen(false)}
        onSaved={(created) => setEppList((prev) => [created, ...prev])}
        actor={{ id: session.usuarioId, nombre: session.nombre, rol: session.rol }}
        toast={toastRef}
      />

      <InspeccionDispositivoDialog
        visible={inspeccionOpen}
        dispositivo={selectedDisp}
        onHide={() => setInspeccionOpen(false)}
        onSaved={(updated) =>
          setDispositivos((prev) => prev.map((d) => (d.id === updated.id ? updated : d)))
        }
        actorRol={session.rol}
        toast={toastRef}
      />
    </PageShell>
  );
}
