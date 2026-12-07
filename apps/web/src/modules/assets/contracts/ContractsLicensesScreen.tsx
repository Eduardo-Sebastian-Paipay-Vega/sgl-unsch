'use client';

/**
 * SCR-014 `/contratos-licencias` — Garantías, contratos de soporte y licencias
 * de software (RF-066, RF-067 · R2 · CU-ACT-66, CU-ACT-67 · ADMIN, TECNICO).
 *
 * CMP-001 PageHeader & Toolbar       → OpsPageHeader + botón primario
 * CMP-002 ExpirationAlertsBanner     → ExpirationAlertsBanner.tsx
 * CMP-003 Tabs & Filters             → TabView aquí + ContractsFiltersBar
 * CMP-004 DataTable                  → ContractsLicensesTable.tsx
 * CMP-005 Form dialog                → ContractLicenseFormDialog.tsx
 * CMP-006 Assign dialog              → AssignSeatsDialog.tsx
 * CMP-007 Skeleton & Feedback        → Skeleton/EmptyPanel/ErrorPanel + Toast sticky
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TabView, TabPanel } from 'primereact/tabview';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import { KeyRound, Plus, ShieldCheck } from 'lucide-react';
import { PageShell } from '@/shared/components/layout/PageShell';
import { contractsLicensesAdapter } from '../adapters/contracts-licenses.adapter';
import type {
  ContratoLicenciaDTO,
  PestanaContratos,
  RangoVigencia
} from '../adapters/contracts-licenses.types';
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
import { ExpirationAlertsBanner, ExpirationAlertsBannerSkeleton } from './ExpirationAlertsBanner';
import {
  ContractsFiltersBar,
  ContractsLicensesTable,
  EMPTY_FILTERS,
  PAGE_SIZE,
  hasActiveFilters,
  type TabFilters
} from './ContractsLicensesTable';
import { ContractLicenseFormDialog } from './ContractLicenseFormDialog';
import { AssignSeatsDialog } from './AssignSeatsDialog';

const TABS: PestanaContratos[] = ['contratos', 'licencias'];
const AMBITO: Record<PestanaContratos, string> = {
  contratos: 'garantías y contratos',
  licencias: 'licencias de software'
};

/** Muestra un Toast sticky una sola vez por cada error nuevo. */
function useErrorToast(toast: React.RefObject<Toast | null>, error: unknown, active: boolean) {
  const last = useRef<unknown>(null);
  useEffect(() => {
    if (active && error && last.current !== error) {
      last.current = error;
      showErrorToast(toast, error);
    }
  }, [toast, error, active]);
}

export function ContractsLicensesScreen() {
  const toast = useRef<Toast>(null);
  const session = useOpsSession();
  const canWrite = session?.rol === 'ADMIN' || session?.rol === 'TECNICO';

  const [tabIndex, setTabIndex] = useState(0);
  const pestana = TABS[tabIndex];
  const [filters, setFilters] = useState<Record<PestanaContratos, TabFilters>>({
    contratos: EMPTY_FILTERS,
    licencias: EMPTY_FILTERS
  });
  const qContratos = useDebouncedValue(filters.contratos.q, 300);
  const qLicencias = useDebouncedValue(filters.licencias.q, 300);
  const debouncedQ = pestana === 'contratos' ? qContratos : qLicencias;
  const current = filters[pestana];
  const [refreshKey, setRefreshKey] = useState(0);

  const resumen = useAsyncQuery((signal) => contractsLicensesAdapter.obtenerResumen(signal), [refreshKey], {
    enabled: session !== null
  });
  const list = useAsyncQuery(
    (signal) =>
      contractsLicensesAdapter.listar(
        {
          pestana,
          q: debouncedQ.trim() || undefined,
          vigencia: current.vigencia,
          tipo: pestana === 'contratos' ? current.tipo : null,
          page: current.page,
          page_size: PAGE_SIZE
        },
        signal
      ),
    [pestana, debouncedQ, current.vigencia, current.tipo, current.page, refreshKey],
    { enabled: session !== null }
  );

  useErrorToast(toast, list.error, list.status === 'error');
  useErrorToast(toast, resumen.error, resumen.status === 'error');

  const patchFilters = useCallback(
    (patch: Partial<TabFilters>) => {
      setFilters((prev) => ({
        ...prev,
        [pestana]: { ...prev[pestana], ...patch, page: patch.page ?? 0 }
      }));
    },
    [pestana]
  );

  const [formState, setFormState] = useState<{ open: boolean; row: ContratoLicenciaDTO | null }>({ open: false, row: null });
  const [assignRow, setAssignRow] = useState<ContratoLicenciaDTO | null>(null);

  const refresh = () => setRefreshKey((k) => k + 1);

  const openCreate = () => setFormState({ open: true, row: null });

  const primaryLabel = pestana === 'licencias' ? 'Registrar licencia' : 'Registrar contrato / garantía';

  const tabHeader = (p: PestanaContratos) => (p === 'contratos' ? 'Garantías y contratos' : 'Licencias de software');

  function renderTabContent(p: PestanaContratos) {
    const f = filters[p];
    const loadingFirst = session === null || (list.status === 'loading' && !list.data);
    const conteo = resumen.data?.[p];
    return (
      <div className="flex flex-col gap-4">
        {resumen.status === 'error' && !resumen.data ? (
          <ErrorPanel error={resumen.error} onRetry={resumen.reload} title="No se pudo calcular el resumen de vencimientos" />
        ) : !conteo ? (
          <ExpirationAlertsBannerSkeleton />
        ) : (
          <ExpirationAlertsBanner conteo={conteo} ambito={AMBITO[p]} activo={f.vigencia} onSelect={(rango: RangoVigencia | null) => patchFilters({ vigencia: rango })} />
        )}

        <ContractsFiltersBar pestana={p} filters={f} onChange={patchFilters} />

        <p className="sr-only" aria-live="polite">
          {list.data && list.status === 'success' ? `${list.data.total} registros de ${AMBITO[p]}.` : ''}
        </p>

        {list.status === 'error' && !list.data ? (
          <ErrorPanel error={list.error} onRetry={list.reload} />
        ) : loadingFirst ? (
          <TableSkeleton rows={6} columns={6} label={`Cargando ${AMBITO[p]}`} />
        ) : list.data && list.data.total === 0 ? (
          hasActiveFilters(f) ? (
            <EmptyPanel
              variant="no-results"
              title="Ningún registro coincide con los filtros"
              description="Pruebe con otro nombre o proveedor, o quite el filtro de vigencia."
              action={
                <Button type="button" label="Limpiar filtros" outlined className="min-h-[44px]" onClick={() => patchFilters({ q: '', vigencia: null, tipo: null })} />
              }
            />
          ) : (
            <EmptyPanel
              variant="first-use"
              title="No se registran licencias ni pólizas configuradas"
              description={
                p === 'licencias'
                  ? 'Registre el primer paquete de licencias de software académico o científico para controlar sus asientos y su vencimiento.'
                  : 'Registre la primera garantía de fábrica o contrato de soporte técnico para recibir alertas a 30, 60 y 90 días.'
              }
              action={
                canWrite ? (
                  <Button type="button" label={primaryLabel} icon={<Plus aria-hidden="true" className="mr-2 h-4 w-4" />} outlined className="min-h-[44px]" onClick={openCreate} />
                ) : undefined
              }
            />
          )
        ) : list.data ? (
          <>
            {list.status === 'error' ? <ErrorPanel error={list.error} onRetry={list.reload} title="No se pudo actualizar el listado" /> : null}
            <ContractsLicensesTable
              pestana={p}
              page={list.data}
              loading={list.isFetching}
              first={f.page * PAGE_SIZE}
              canWrite={canWrite}
              onPage={(pageIndex) => patchFilters({ page: pageIndex })}
              onAssign={setAssignRow}
              onEdit={(row) => setFormState({ open: true, row })}
            />
          </>
        ) : null}
      </div>
    );
  }

  return (
    <PageShell>
      <Toast ref={toast} position="top-right" />
      <OpsPageHeader
        crumbs={[{ label: 'Inventario', href: '/activos' }, { label: 'Contratos y licencias' }]}
        title="Garantías, contratos de soporte y licencias"
        subtitle="Controle la vigencia de garantías y contratos, y los asientos asignados de cada licencia de software."
        trace="SCR-014 · RF-066 · RF-067 · CU-ACT-66 · CU-ACT-67"
        actions={
          canWrite ? (
            <Button
              type="button"
              label={primaryLabel}
              icon={<Plus aria-hidden="true" className="mr-2 h-4 w-4" />}
              onClick={openCreate}
              className="w-full md:w-auto"
            />
          ) : undefined
        }
      />

      <ReleaseNote release="R2">
        RF-066 y RF-067 pertenecen al Release 2. Los datos provienen de un adaptador Frontend-First hasta que se publique la migración de
        garantías y licencias.
      </ReleaseNote>

      {session && !canWrite ? (
        <Message
          severity="warn"
          className="w-full justify-start"
          text="Acceso de solo lectura (403): su rol no puede registrar contratos ni asignar licencias. Estas acciones están reservadas a ADMIN y TECNICO."
        />
      ) : null}

      <TabView
        activeIndex={tabIndex}
        onTabChange={(e) => setTabIndex(e.index)}
        className="[&_.p-tabview-nav-link]:min-h-[44px]"
        pt={{ panelContainer: { className: 'px-0' } }}
      >
        <TabPanel header={tabHeader('contratos')} leftIcon={<ShieldCheck aria-hidden="true" className="mr-2 h-4 w-4" />}>
          {tabIndex === 0 ? renderTabContent('contratos') : null}
        </TabPanel>
        <TabPanel header={tabHeader('licencias')} leftIcon={<KeyRound aria-hidden="true" className="mr-2 h-4 w-4" />}>
          {tabIndex === 1 ? renderTabContent('licencias') : null}
        </TabPanel>
      </TabView>

      {canWrite ? (
        <>
          <ContractLicenseFormDialog
            visible={formState.open}
            pestana={formState.row ? (formState.row.tipo === 'LICENCIA_SOFTWARE' ? 'licencias' : 'contratos') : pestana}
            row={formState.row}
            toast={toast}
            onHide={() => setFormState({ open: false, row: null })}
            onSaved={(dto, mode) => {
              setFormState({ open: false, row: null });
              showSuccessToast(toast, mode === 'create' ? 'Registro creado' : 'Cambios guardados', dto.nombre);
              refresh();
            }}
          />
          <AssignSeatsDialog
            visible={assignRow !== null}
            row={assignRow}
            toast={toast}
            onHide={() => setAssignRow(null)}
            onSaved={(dto) => {
              setAssignRow(null);
              showSuccessToast(toast, 'Asignación guardada', `${dto.asientos_usados} de ${dto.cantidad_licencias} asignados · ${dto.nombre}`);
              refresh();
            }}
          />
        </>
      ) : null}
    </PageShell>
  );
}
