'use client';

/**
 * SCR-015 `/insumos` — Kardex de Insumos (PEPS), RESPEL / RAEE y Cadena de Custodia.
 * RF-078 (MVP) · RF-081 (R2) · RF-086 (R2) · CU-ACT-78, CU-ACT-81, CU-ACT-86.
 * Roles: RESPONSABLE_LAB (operación completa); ADMIN (consulta + custodia RF-086).
 *
 * CMP-001 PageHeader & Toolbar · CMP-002 StockAlertsBanner · CMP-003 TabView + filtros
 * · CMP-004 tablas (SuppliesTables) · CMP-005 KardexMovementDialog
 * · CMP-006 RespelRaeeCustodyDialog · CMP-007 estados (SuppliesFeedback).
 *
 * Cada pestaña carga sus datos en la primera activación (TabView renderActiveOnly) y los
 * conserva al volver. Los datos llegan solo por `suppliesKardexAdapter` (Frontend-First).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TabView, TabPanel } from 'primereact/tabview';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { Skeleton } from 'primereact/skeleton';
import { FlaskConical, History, Plus, Search, ShieldAlert, ShieldX, Recycle, ClipboardList } from 'lucide-react';
import { PageShell } from '@/shared/components/layout/PageShell';
import { suppliesKardexAdapter } from '../adapters/supplies-kardex.adapter';
import type {
  InsumoConLotesDTO,
  RegistrarMovimientoResultDTO,
  TipoMovimientoKardex,
  TipoResiduo
} from '../adapters/supplies-kardex.types';
import { TIPOS_MOVIMIENTO } from '../adapters/supplies-kardex.types';
import { useAsyncQuery, useDebouncedValue, useOpsSession } from '../ops-shared/hooks';
import { EmptyPanel, ErrorPanel, OpsPageHeader, ReleaseNote, formatQty, showSuccessToast } from '../ops-shared/components';
import { StockAlertsBanner, type StockFilter } from './StockAlertsBanner';
import { CustodiaTable, KardexTable, ResiduosTable, StockTable } from './SuppliesTables';
import { KardexMovementDialog, type KardexMovementPreset } from './KardexMovementDialog';
import { RespelRaeeCustodyDialog, type RegistroAmbientalModo } from './RespelRaeeCustodyDialog';
import { TabDataState, useQueryErrorToast } from './SuppliesFeedback';
import { clasificarVencimiento, esBajoStock, resumirAlertas } from './supplies-logic';

const TAB = { STOCK: 0, KARDEX: 1, RESIDUOS: 2, CUSTODIA: 3 } as const;

const STOCK_FILTER_OPTIONS: { label: string; value: StockFilter }[] = [
  { label: 'Todos los insumos', value: 'TODOS' },
  { label: 'Bajo stock mínimo', value: 'BAJO_STOCK' },
  { label: 'Lotes por vencer o vencidos', value: 'POR_VENCER' }
];

const TIPO_FILTER_OPTIONS = [
  { label: 'Todos los tipos', value: null },
  ...TIPOS_MOVIMIENTO.map((t) => ({ label: t === 'DEVOLUCION' ? 'DEVOLUCIÓN' : t, value: t }))
];

const RESIDUO_FILTER_OPTIONS: { label: string; value: TipoResiduo | null }[] = [
  { label: 'RESPEL y RAEE', value: null },
  { label: 'Solo RESPEL', value: 'RESPEL' },
  { label: 'Solo RAEE', value: 'RAEE' }
];

const FILTER_INPUT = 'min-h-[44px] w-full text-base md:text-sm';
const FILTER_DROPDOWN = 'w-full min-h-[44px] [&_.p-dropdown-label]:text-base md:[&_.p-dropdown-label]:text-sm';

function matchesText(i: InsumoConLotesDTO, q: string): boolean {
  if (!q) return true;
  const n = q.toLowerCase();
  return i.codigo.toLowerCase().includes(n) || i.nombre.toLowerCase().includes(n) || i.lotes.some((l) => l.lote_codigo.toLowerCase().includes(n));
}

export function SuppliesScreen() {
  const toast = useRef<Toast>(null);
  const session = useOpsSession('RESPONSABLE_LAB');
  const rol = session?.rol ?? null;
  const canView = rol === 'RESPONSABLE_LAB' || rol === 'ADMIN';
  const canMove = rol === 'RESPONSABLE_LAB';
  const canWaste = rol === 'RESPONSABLE_LAB';
  const canCustody = rol === 'RESPONSABLE_LAB' || rol === 'ADMIN';

  /* -------- Laboratorio (ámbito) -------- */
  const labs = useAsyncQuery((s) => suppliesKardexAdapter.listarLaboratorios(s), [], { enabled: canView });
  const [labId, setLabId] = useState<string | null>(null);
  useEffect(() => {
    if (!labId && labs.data?.length) {
      setLabId((labs.data.find((l) => l.total_insumos > 0) ?? labs.data[0]).id);
    }
  }, [labs.data, labId]);
  const lab = labs.data?.find((l) => l.id === labId) ?? null;

  /* -------- Pestañas (carga diferida en la primera activación) -------- */
  const [activeIndex, setActiveIndex] = useState<number>(TAB.STOCK);
  const [visited, setVisited] = useState<ReadonlySet<number>>(() => new Set([TAB.STOCK]));
  const activate = useCallback((index: number) => {
    setActiveIndex(index);
    setVisited((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
  }, []);

  /* -------- Filtros -------- */
  const [stockFilter, setStockFilter] = useState<StockFilter>('TODOS');
  const [stockText, setStockText] = useState('');
  const stockQ = useDebouncedValue(stockText.trim(), 300);
  const [kardexText, setKardexText] = useState('');
  const kardexQ = useDebouncedValue(kardexText.trim(), 300);
  const [kardexTipo, setKardexTipo] = useState<TipoMovimientoKardex | null>(null);
  const [residuoTipo, setResiduoTipo] = useState<TipoResiduo | null>(null);

  /* -------- Consultas -------- */
  const ready = canView && !!labId;
  const insumos = useAsyncQuery((s) => suppliesKardexAdapter.listarInsumos(labId as string, s), [labId], { enabled: ready });
  const kardex = useAsyncQuery(
    (s) => suppliesKardexAdapter.listarKardex({ laboratorio_id: labId as string, texto: kardexQ, tipo_movimiento: kardexTipo }, s),
    [labId, kardexQ, kardexTipo],
    { enabled: ready && visited.has(TAB.KARDEX) }
  );
  const residuos = useAsyncQuery((s) => suppliesKardexAdapter.listarResiduos(labId as string, s), [labId], {
    enabled: ready && visited.has(TAB.RESIDUOS)
  });
  const [wasteDialog, setWasteDialog] = useState<{ visible: boolean; modo: RegistroAmbientalModo }>({ visible: false, modo: 'RESIDUO' });
  const msds = useAsyncQuery((s) => suppliesKardexAdapter.listarHojasMsds(s), [], {
    enabled: ready && (visited.has(TAB.RESIDUOS) || wasteDialog.visible)
  });
  const custodias = useAsyncQuery((s) => suppliesKardexAdapter.listarCustodias(labId as string, s), [labId], {
    enabled: ready && visited.has(TAB.CUSTODIA)
  });

  useQueryErrorToast(labs, toast, 'No se cargaron los laboratorios');
  useQueryErrorToast(insumos, toast, 'No se cargó el stock de insumos');
  useQueryErrorToast(kardex, toast, 'No se cargó el Kardex');
  useQueryErrorToast(residuos, toast, 'No se cargaron los residuos');
  useQueryErrorToast(custodias, toast, 'No se cargó la cadena de custodia');

  const resumen = useMemo(() => (insumos.data ? resumirAlertas(insumos.data) : null), [insumos.data]);
  const stockRows = useMemo(() => {
    const rows = insumos.data ?? [];
    return rows.filter((i) => {
      if (!matchesText(i, stockQ)) return false;
      if (stockFilter === 'BAJO_STOCK') return esBajoStock(i);
      if (stockFilter === 'POR_VENCER') {
        return i.lotes.some((l) => {
          const e = clasificarVencimiento(l.fecha_vencimiento);
          return l.saldo > 0 && (e === 'POR_VENCER' || e === 'VENCIDO');
        });
      }
      return true;
    });
  }, [insumos.data, stockQ, stockFilter]);
  const residuoRows = useMemo(
    () => (residuos.data ?? []).filter((r) => !residuoTipo || r.tipo_residuo === residuoTipo),
    [residuos.data, residuoTipo]
  );

  /* -------- Diálogos -------- */
  const [movementDialog, setMovementDialog] = useState<{ visible: boolean; preset: KardexMovementPreset | null }>({
    visible: false,
    preset: null
  });

  const handleAlertFilter = (f: StockFilter) => {
    setStockFilter(f);
    activate(TAB.STOCK);
  };

  const handleMovementSaved = (result: RegistrarMovimientoResultDTO) => {
    setMovementDialog({ visible: false, preset: null });
    showSuccessToast(
      toast,
      `${result.movimiento.tipo_movimiento} registrado`,
      `${result.movimiento.insumo_codigo} · lote ${result.lote.lote_codigo} · saldo ${formatQty(result.lote.saldo)} ${result.movimiento.unidad_medida}`
    );
    insumos.reload();
    if (visited.has(TAB.KARDEX)) kardex.reload();
  };

  const handleWasteSaved = (modo: RegistroAmbientalModo) => {
    setWasteDialog((d) => ({ ...d, visible: false }));
    if (modo === 'RESIDUO') {
      showSuccessToast(toast, 'Residuo registrado', 'El registro ambiental quedó asociado al laboratorio.');
      residuos.reload();
    } else {
      showSuccessToast(toast, 'Evento de custodia registrado', 'La trazabilidad de la muestra fue actualizada.');
      custodias.reload();
    }
  };

  /* -------- Acción primaria contextual (máx. 1) -------- */
  const primaryAction = (() => {
    const icon = <Plus className="mr-2 h-4 w-4" aria-hidden="true" />;
    const noLab = !labId;
    if (activeIndex === TAB.RESIDUOS) {
      return canWaste ? (
        <Button type="button" label="Registrar residuo" icon={icon} disabled={noLab} onClick={() => setWasteDialog({ visible: true, modo: 'RESIDUO' })} />
      ) : null;
    }
    if (activeIndex === TAB.CUSTODIA) {
      return canCustody ? (
        <Button type="button" label="Registrar custodia" icon={icon} disabled={noLab} onClick={() => setWasteDialog({ visible: true, modo: 'CUSTODIA' })} />
      ) : null;
    }
    return canMove ? (
      <Button
        type="button"
        label="Registrar movimiento"
        icon={icon}
        disabled={noLab || insumos.status !== 'success'}
        onClick={() => setMovementDialog({ visible: true, preset: null })}
      />
    ) : null;
  })();

  const reloadActive = () => {
    if (activeIndex === TAB.STOCK) insumos.reload();
    else if (activeIndex === TAB.KARDEX) kardex.reload();
    else if (activeIndex === TAB.RESIDUOS) {
      residuos.reload();
      msds.reload();
    } else custodias.reload();
  };
  const activeFetching =
    (activeIndex === TAB.STOCK && insumos.isFetching) ||
    (activeIndex === TAB.KARDEX && kardex.isFetching) ||
    (activeIndex === TAB.RESIDUOS && residuos.isFetching) ||
    (activeIndex === TAB.CUSTODIA && custodias.isFetching);

  const labSelector = canView ? (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <label htmlFor="insumos-lab" className="text-xs font-medium text-muted-foreground whitespace-nowrap">
          Laboratorio
        </label>
        {labs.status === 'loading' && !labs.data ? (
          <Skeleton width="18rem" height="36px" />
        ) : labs.status === 'error' && !labs.data ? (
          <ErrorPanel error={labs.error} onRetry={labs.reload} title="No se pudieron cargar los laboratorios" />
        ) : (
          <Dropdown
            inputId="insumos-lab"
            value={labId}
            options={(labs.data ?? []).map((l) => ({ label: `${l.codigo_sala} — ${l.nombre_lab}`, value: l.id }))}
            onChange={(e) => {
              setLabId(e.value as string);
              setStockFilter('TODOS');
            }}
            filter
            filterBy="label"
            placeholder="Seleccione el laboratorio"
            emptyFilterMessage="Ningún laboratorio coincide"
            className="w-full sm:w-80 [&_.p-dropdown-label]:text-sm"
            panelClassName="max-w-[90vw]"
          />
        )}
      </div>
    </div>
  ) : undefined;

  /* -------- Render -------- */
  const header = (
    <OpsPageHeader
      crumbs={[{ label: 'Inventario y activos', href: '/activos' }, { label: 'Insumos y residuos' }]}
      title="Kardex de insumos, RESPEL y RAEE"
      subtitle={lab ? `${lab.codigo_sala} · ${lab.nombre_lab}` : 'Control PEPS de consumibles, gestión ambiental y custodia de muestras'}
      trace="SCR-015 · RF-078 (MVP) · RF-081 (R2) · RF-086 (R2)"
      onRefresh={canView ? reloadActive : undefined}
      isRefreshing={activeFetching}
      refreshDisabled={!labId}
      actions={canView ? primaryAction : undefined}
      toolbarLeft={labSelector}
      toolbarRight={
        canView && rol === 'ADMIN' ? (
          <p className="text-xs text-muted-foreground">
            Modo consulta (ADMIN): puede registrar eventos de custodia, no movimientos de Kardex.
          </p>
        ) : undefined
      }
    />
  );

  if (session && !canView) {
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
                <p className="font-semibold">Acceso restringido</p>
                <p className="text-sm">
                  El Kardex de insumos corresponde al rol RESPONSABLE_LAB (ADMIN en consulta y custodia). Su rol actual es {session.rol}.
                </p>
              </div>
            </div>
          }
        />
      </PageShell>
    );
  }

  const tabHeader = (label: string, Icon: typeof FlaskConical, release?: 'R2') => (
    <span className="flex min-h-[28px] items-center gap-2 whitespace-nowrap">
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
      {release ? <span className="rounded-full border border-border px-1.5 text-[11px] font-semibold text-muted-foreground">{release}</span> : null}
    </span>
  );

  // Sin laboratorios registrados no hay ámbito que consultar: estado vacío en vez de esqueletos infinitos.
  if (labs.status === 'success' && labs.data && labs.data.length === 0) {
    return (
      <PageShell>
        {header}
        <EmptyPanel
          variant="first-use"
          title="Aún no hay laboratorios registrados"
          description="Registre un laboratorio en el módulo Laboratorios para gestionar su stock de insumos y Kardex."
        />
      </PageShell>
    );
  }

  // Si los laboratorios no cargan no hay ámbito (`labId`) y las consultas dependientes nunca se habilitan:
  // queda solo la cabecera (su selector ya muestra el error con «Reintentar») en lugar de esqueletos infinitos (T-06).
  if (canView && labs.status === 'error' && !labs.data) {
    return (
      <PageShell>
        <Toast ref={toast} position="top-right" />
        {header}
      </PageShell>
    );
  }

  return (
    <PageShell>
      <Toast ref={toast} position="top-right" />
      <ConfirmDialog />
      {header}

      <StockAlertsBanner
        resumen={resumen}
        loading={!labId || (insumos.status === 'loading' && !insumos.data)}
        activeFilter={stockFilter}
        onFilter={handleAlertFilter}
      />

      <TabView
        activeIndex={activeIndex}
        onTabChange={(e) => activate(e.index)}
        renderActiveOnly
        scrollable
        className="[&_.p-tabview-nav-link]:min-h-[44px]"
      >
        {/* ---------------- Catálogo / Stock (RF-078, MVP) ---------------- */}
        <TabPanel header={tabHeader('Catálogo / Stock', FlaskConical)}>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_18rem]">
              <span className="relative block w-full">
                <label htmlFor="insumos-buscar" className="sr-only">
                  Buscar por código, denominación o lote
                </label>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden="true" />
                <InputText
                  id="insumos-buscar"
                  type="search"
                  value={stockText}
                  onChange={(e) => setStockText(e.target.value)}
                  placeholder="Buscar por código, denominación o lote"
                  className={`${FILTER_INPUT} pl-9`}
                />
              </span>
              <div>
                <label htmlFor="insumos-estado" className="sr-only">
                  Filtrar por alerta
                </label>
                <Dropdown
                  inputId="insumos-estado"
                  value={stockFilter}
                  options={STOCK_FILTER_OPTIONS}
                  onChange={(e) => setStockFilter(e.value as StockFilter)}
                  className={FILTER_DROPDOWN}
                />
              </div>
            </div>
            <TabDataState
              query={insumos}
              isEmpty={() => stockRows.length === 0}
              isFiltered={(insumos.data?.length ?? 0) > 0}
              columns={7}
              errorTitle="No se pudo cargar el stock de insumos"
              firstUse={{
                title: 'Sin insumos registrados en este laboratorio',
                description: 'El catálogo de insumos del laboratorio aún está vacío. Cuando se den de alta sus insumos podrá registrar el primer INGRESO de lote e iniciar el control PEPS.',
                action: (
                  <Button
                    type="button"
                    outlined
                    label="Elegir otro laboratorio"
                    onClick={() => document.getElementById('insumos-lab')?.focus()}
                    className="min-h-[44px]"
                  />
                )
              }}
              noResults={{
                title: 'Ningún insumo coincide con los filtros',
                description: 'Pruebe con otro término o quite el filtro de alertas.',
                action: (
                  <Button
                    type="button"
                    text
                    label="Limpiar filtros"
                    onClick={() => {
                      setStockText('');
                      setStockFilter('TODOS');
                    }}
                    className="min-h-[44px]"
                  />
                )
              }}
            >
              {() => (
                <>
                  <p className="text-xs text-gray-600 tabular-nums" aria-live="polite">
                    {stockRows.length} de {insumos.data?.length ?? 0} insumos · despliegue una fila para ver sus lotes en orden PEPS.
                  </p>
                  <StockTable
                    insumos={stockRows}
                    canMove={canMove}
                    onRegisterSalida={(i) => setMovementDialog({ visible: true, preset: { insumoId: i.id, tipo: 'SALIDA' } })}
                  />
                </>
              )}
            </TabDataState>
          </div>
        </TabPanel>

        {/* ---------------- Kardex append-only (RF-078, MVP) ---------------- */}
        <TabPanel header={tabHeader('Kardex', History)}>
          <div className="flex flex-col gap-4">
            <Message
              severity="info"
              className="w-full justify-start"
              text="Registro inmutable (append-only): los movimientos no se editan ni eliminan. Las correcciones se registran como AJUSTE o MERMA con motivo obligatorio."
            />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_16rem]">
              <span className="relative block w-full">
                <label htmlFor="kardex-buscar" className="sr-only">
                  Buscar movimientos por insumo o lote
                </label>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden="true" />
                <InputText
                  id="kardex-buscar"
                  type="search"
                  value={kardexText}
                  onChange={(e) => setKardexText(e.target.value)}
                  placeholder="Buscar por código, denominación o lote"
                  className={`${FILTER_INPUT} pl-9`}
                />
              </span>
              <div>
                <label htmlFor="kardex-tipo" className="sr-only">
                  Tipo de movimiento
                </label>
                <Dropdown
                  inputId="kardex-tipo"
                  value={kardexTipo}
                  options={TIPO_FILTER_OPTIONS}
                  onChange={(e) => setKardexTipo((e.value as TipoMovimientoKardex | null) ?? null)}
                  className={FILTER_DROPDOWN}
                />
              </div>
            </div>
            <TabDataState
              query={kardex}
              isEmpty={(d) => d.items.length === 0}
              isFiltered={!!kardexQ || !!kardexTipo}
              columns={8}
              errorTitle="No se pudo cargar el Kardex"
              firstUse={{
                title: 'Sin movimientos de Kardex en este laboratorio',
                description: 'Los ingresos, salidas, devoluciones, ajustes y mermas aparecerán aquí en orden cronológico.'
              }}
              noResults={{
                title: 'Ningún movimiento coincide con los filtros',
                action: (
                  <Button
                    type="button"
                    text
                    label="Limpiar filtros"
                    onClick={() => {
                      setKardexText('');
                      setKardexTipo(null);
                    }}
                    className="min-h-[44px]"
                  />
                )
              }}
            >
              {(d) => (
                <>
                  {d.truncado ? (
                    <Message
                      severity="warn"
                      className="w-full justify-start"
                      text={`Se muestran los ${d.limite} movimientos más recientes de ${d.total}. Refine la búsqueda para ver registros anteriores.`}
                    />
                  ) : (
                    <p className="text-xs text-gray-600 tabular-nums" aria-live="polite">
                      {d.total} movimiento{d.total === 1 ? '' : 's'} · más recientes primero
                    </p>
                  )}
                  <KardexTable movimientos={d.items} />
                </>
              )}
            </TabDataState>
          </div>
        </TabPanel>

        {/* ---------------- RESPEL / RAEE (RF-081, R2) ---------------- */}
        <TabPanel header={tabHeader('RESPEL / RAEE', Recycle, 'R2')}>
          <div className="flex flex-col gap-4">
            <ReleaseNote release="R2">
              Gestión ambiental RF-081. Todo RESPEL exige su hoja de seguridad MSDS vigente; todo RAEE se vincula a un activo patrimonial. La
              tabla dedicada se crea en la migración R2.
            </ReleaseNote>
            {msds.status === 'success' && msds.data && msds.data.filter((h) => h.vigente).length === 0 ? (
              <Message
                severity="warn"
                className="w-full justify-start"
                content={
                  <p className="flex items-center gap-2 text-sm">
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    No hay hojas MSDS vigentes: no será posible registrar RESPEL hasta cargarlas en SST.
                  </p>
                }
              />
            ) : null}
            <div className="md:max-w-xs">
              <label htmlFor="residuo-tipo" className="sr-only">
                Tipo de residuo
              </label>
              <Dropdown
                inputId="residuo-tipo"
                value={residuoTipo}
                options={RESIDUO_FILTER_OPTIONS}
                onChange={(e) => setResiduoTipo((e.value as TipoResiduo | null) ?? null)}
                className={FILTER_DROPDOWN}
              />
            </div>
            <TabDataState
              query={residuos}
              isEmpty={() => residuoRows.length === 0}
              isFiltered={(residuos.data?.length ?? 0) > 0}
              columns={7}
              errorTitle="No se pudieron cargar los residuos"
              firstUse={{
                title: 'Sin residuos RESPEL o RAEE registrados',
                description: 'Registre la generación de residuos peligrosos o electrónicos para la trazabilidad ambiental del laboratorio.'
              }}
              noResults={{
                title: 'Ningún residuo del tipo seleccionado',
                action: <Button type="button" text label="Ver todos" onClick={() => setResiduoTipo(null)} className="min-h-[44px]" />
              }}
            >
              {() => <ResiduosTable residuos={residuoRows} />}
            </TabDataState>
          </div>
        </TabPanel>

        {/* ---------------- Cadena de custodia (RF-086, R2) ---------------- */}
        <TabPanel header={tabHeader('Cadena de custodia', ClipboardList, 'R2')}>
          <div className="flex flex-col gap-4">
            <ReleaseNote release="R2">
              Cadena de custodia de muestras RF-086: cada entrega y recepción queda registrada con responsables, fecha, hora y precinto.
            </ReleaseNote>
            <TabDataState
              query={custodias}
              isEmpty={(d) => d.length === 0}
              isFiltered={false}
              columns={7}
              errorTitle="No se pudo cargar la cadena de custodia"
              firstUse={{
                title: 'Sin eventos de custodia en este laboratorio',
                description: 'Registre la recepción de la primera muestra para iniciar su cadena de custodia.'
              }}
              noResults={{ title: 'Sin resultados' }}
            >
              {(d) => <CustodiaTable eventos={d} />}
            </TabDataState>
          </div>
        </TabPanel>
      </TabView>

      {labId ? (
        <>
          <KardexMovementDialog
            visible={movementDialog.visible}
            onHide={() => setMovementDialog({ visible: false, preset: null })}
            laboratorioId={labId}
            insumos={insumos.data ?? []}
            preset={movementDialog.preset}
            onSubmit={(input, key) => suppliesKardexAdapter.registrarMovimiento(input, key)}
            onSaved={handleMovementSaved}
            onStale={insumos.reload}
            toast={toast}
          />
          <RespelRaeeCustodyDialog
            visible={wasteDialog.visible}
            modo={wasteDialog.modo}
            onHide={() => setWasteDialog((d) => ({ ...d, visible: false }))}
            laboratorioId={labId}
            hojasMsds={msds.data ?? []}
            msdsLoading={msds.status === 'loading'}
            onSubmitResiduo={(input, key) => suppliesKardexAdapter.registrarResiduo(input, key)}
            onSubmitCustodia={(input, key) => suppliesKardexAdapter.registrarCustodia(input, key)}
            onSaved={handleWasteSaved}
            toast={toast}
          />
        </>
      ) : null}
    </PageShell>
  );
}
