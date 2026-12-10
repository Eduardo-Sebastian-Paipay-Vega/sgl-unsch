'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';
import { PageHeader } from '@/shared/components/page-header';
import { PageShell } from '@/shared/components/layout/PageShell';
import { useRouter } from 'next/navigation';
import { SelectButton, type SelectButtonChangeEvent } from 'primereact/selectbutton';
import { Toolbar } from 'primereact/toolbar';
import { InputText } from 'primereact/inputtext';
import { FloatLabel } from 'primereact/floatlabel';
import { Dropdown, type DropdownChangeEvent } from 'primereact/dropdown';
import { DataView } from 'primereact/dataview';
import { Card } from 'primereact/card';
import { Tag } from 'primereact/tag';
import { ProgressBar } from 'primereact/progressbar';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Paginator, type PaginatorPageChangeEvent } from 'primereact/paginator';
import { Sidebar } from 'primereact/sidebar';
import { Dialog } from 'primereact/dialog';
import { RadioButton, type RadioButtonChangeEvent } from 'primereact/radiobutton';
import { InputNumber, type InputNumberValueChangeEvent } from 'primereact/inputnumber';
import { Checkbox, type CheckboxChangeEvent } from 'primereact/checkbox';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Skeleton } from 'primereact/skeleton';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import { Tooltip } from 'primereact/tooltip';
import { Button } from 'primereact/button';
import {
  CANONICAL_ROLES_CATALOG,
  identityAdapter,
  IdentityAdapterError,
  type CanonicalRoleCode,
  type EscuelaDTO,
  type FacultadDTO,
  type IdentityUiSimulationMode,
  type LaboratorioDTO,
  type LaboratorioSummaryDTO,
  type TipoAmbienteCode
} from '@/modules/identity/adapters/identity.adapter';

type ViewLayoutMode = 'grid' | 'table';
type AmbienteFilterType = 'TODOS' | TipoAmbienteCode;

const VIEW_OPTIONS: Array<{ icon: string; value: ViewLayoutMode; label: string }> = [
  { icon: 'th-large', value: 'grid', label: 'Grilla' },
  { icon: 'list', value: 'table', label: 'Tabla' }
];

const TIPO_AMBIENTE_FILTER_OPTIONS: Array<{ label: string; value: AmbienteFilterType }> = [
  { label: 'Todos', value: 'TODOS' },
  { label: 'Laboratorios', value: 'LABORATORIO' },
  { label: 'Depósitos (0 puestos)', value: 'DEPOSITO' }
];

/**
 * SCR-006 (`/laboratorios`) — Directorio y Catálogo de Laboratorios y Salas Especializadas.
 * RF-005 · CU-ORG-05 · Roles: ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO.
 * Implementa todos los componentes CMP-001..CMP-006 de `docs/frontend/pantallas/laboratorios/01_frontend.md`:
 * - BreadCrumb + SelectButton (Grilla / Tabla)
 * - Toolbar con debounce 300ms + Dropdown Facultad + SelectButton Tipo Ambiente + filtro por ámbito RBAC
 * - LabCardGrid (DataView + Card + Tag + ProgressBar + Button + Paginator)
 * - LabAuditTable (DataTable + Column + Paginator con cabecera fija y acciones frozen derecha)
 * - LabSummaryDrawer (Sidebar derecho con resumen GET /api/v1/laboratorios/{id}/summary)
 * - Dialog de ajuste rápido (ADMIN) con dismissableMask={false} y RadioButton tipo_ambiente haciendo cumplir DEPOSITO = 0 (RN-ORG-09)
 * - 5 estados UI completos (Ideal, Loading/Skeleton, Empty first-use y no-results, Error con Reintentar, Overflow con Tooltip)
 */
export function LaboratoriosScreen() {
  const router = useRouter();
  const toastRef = useRef<Toast>(null);

  const [uiMode, setUiMode] = useState<IdentityUiSimulationMode>('ideal');
  const [rolActivo, setRolActivo] = useState<CanonicalRoleCode>('ADMIN');
  const [viewMode, setViewMode] = useState<ViewLayoutMode>('grid');
  const [isMobileView, setIsMobileView] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<{ message: string; traceId: string } | null>(null);

  const [facultadFilterId, setFacultadFilterId] = useState<string | null>(null);
  const [tipoAmbienteFilter, setTipoAmbienteFilter] = useState<AmbienteFilterType>('TODOS');
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [searchTouched, setSearchTouched] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [laboratorios, setLaboratorios] = useState<LaboratorioDTO[]>([]);
  const [facultadesDisponibles, setFacultadesDisponibles] = useState<FacultadDTO[]>([]);
  const [allEscuelas, setAllEscuelas] = useState<EscuelaDTO[]>([]);

  const [first, setFirst] = useState<number>(0);
  const [rows, setRows] = useState<number>(12);

  // CMP-005: LabSummaryDrawer (Sidebar derecho)
  const [drawerVisible, setDrawerVisible] = useState<boolean>(false);
  const [drawerLoading, setDrawerLoading] = useState<boolean>(false);
  const [selectedSummary, setSelectedSummary] = useState<LaboratorioSummaryDTO | null>(null);
  const [lastSelectedLabId, setLastSelectedLabId] = useState<string | null>(null);

  // Dialog de configuración rápida de sala (ADMIN, dismissableMask={false}, RadioButton DEPOSITO = 0 RN-ORG-09)
  const [dialogVisible, setDialogVisible] = useState<boolean>(false);
  const [editingLabId, setEditingLabId] = useState<string | undefined>(undefined);
  const [editingLabVersion, setEditingLabVersion] = useState<number | undefined>(undefined);
  const [formCodigoSala, setFormCodigoSala] = useState<string>('');
  const [formNombreLab, setFormNombreLab] = useState<string>('');
  const [formEscuelaId, setFormEscuelaId] = useState<string>('');
  const [formPabellon, setFormPabellon] = useState<string>('');
  const [formPiso, setFormPiso] = useState<string>('Piso 1');
  const [formTipoAmbiente, setFormTipoAmbiente] = useState<TipoAmbienteCode>('LABORATORIO');
  const [formCapacidad, setFormCapacidad] = useState<number>(30);
  const [formMultidisciplinario, setFormMultidisciplinario] = useState<boolean>(false);
  const [formActivo, setFormActivo] = useState<boolean>(true);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const checkViewport = () => {
      if (typeof window !== 'undefined') {
        const mobile = window.innerWidth < 768;
        setIsMobileView(mobile);
      }
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const validateSearch = useCallback((val: string): string | null => {
    if (val.trim().length > 100) {
      return 'El filtro de búsqueda no puede superar los 100 caracteres.';
    }
    return null;
  }, []);

  // Debounce 300ms
  useEffect(() => {
    const handle = window.setTimeout(() => {
      const err = validateSearch(searchInput);
      if (!err) {
        setDebouncedSearch(searchInput);
        setFirst(0);
      }
    }, 300);
    return () => window.clearTimeout(handle);
  }, [searchInput, validateSearch]);

  const cargarDirectorio = useCallback(
    async (modeOverride?: IdentityUiSimulationMode) => {
      const activeMode = modeOverride ?? uiMode;
      if (activeMode === 'loading') {
        setIsLoading(true);
        setErrorState(null);
        return;
      }

      setIsLoading(true);
      setErrorState(null);

      try {
        const [dirRes, orgRes] = await Promise.all([
          identityAdapter.listarDirectorioLaboratorios({
            mode: activeMode,
            rol_activo: rolActivo,
            facultad_id: facultadFilterId,
            tipo_ambiente: tipoAmbienteFilter,
            busqueda: debouncedSearch
          }),
          identityAdapter.consultarEstructuraOrganizacional({ mode: 'ideal' })
        ]);
        setLaboratorios(dirRes.laboratorios);
        setFacultadesDisponibles(dirRes.facultadesDisponibles);
        setAllEscuelas(orgRes.escuelas);
      } catch (err) {
        const traceId = err instanceof IdentityAdapterError ? err.traceId : 'TRC-LAB-500';
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudo cargar el catálogo de laboratorios.';
        setErrorState({ message, traceId });
        toastRef.current?.show({
          severity: 'error',
          summary: 'Fallo al consultar Directorio de Laboratorios',
          detail: `${message} (${traceId})`,
          sticky: true
        });
      } finally {
        setIsLoading(false);
      }
    },
    [uiMode, rolActivo, facultadFilterId, tipoAmbienteFilter, debouncedSearch]
  );

  useEffect(() => {
    void cargarDirectorio();
  }, [cargarDirectorio]);

  const handleLimpiarFiltros = () => {
    setFacultadFilterId(null);
    setTipoAmbienteFilter('TODOS');
    setSearchInput('');
    setDebouncedSearch('');
    setSearchError(null);
    setFirst(0);
    if (uiMode !== 'ideal') {
      setUiMode('ideal');
    }
  };

  const abrirResumenDrawer = async (lab: LaboratorioDTO) => {
    setLastSelectedLabId(lab.id);
    setDrawerVisible(true);
    setDrawerLoading(true);
    setSelectedSummary(null);

    try {
      const summary = await identityAdapter.obtenerResumenLaboratorio(lab.id);
      setSelectedSummary(summary);
    } catch (err) {
      const traceId = err instanceof IdentityAdapterError ? err.traceId : 'TRC-LAB-SUM-500';
      const msg = err instanceof Error ? err.message : 'No se pudo cargar el resumen de la sala.';
      toastRef.current?.show({
        severity: 'error',
        summary: 'Error al consultar resumen de sala',
        detail: `${msg} (${traceId})`,
        sticky: true
      });
      setDrawerVisible(false);
    } finally {
      setDrawerLoading(false);
    }
  };

  const abrirModalAjusteAmbiente = (lab?: LaboratorioDTO) => {
    setFormErrors({});
    setIsDirty(false);
    if (lab) {
      setLastSelectedLabId(lab.id);
      setEditingLabId(lab.id);
      setEditingLabVersion(lab.version);
      setFormCodigoSala(lab.codigo_sala);
      setFormNombreLab(lab.nombre_lab);
      setFormEscuelaId(lab.escuela_id);
      setFormPabellon(lab.pabellon);
      setFormPiso(lab.piso);
      setFormTipoAmbiente(lab.tipo_ambiente);
      setFormCapacidad(lab.tipo_ambiente === 'DEPOSITO' ? 0 : lab.capacidad_puestos);
      setFormMultidisciplinario(lab.es_multidisciplinario);
      setFormActivo(lab.esta_activo);
    } else {
      setEditingLabId(undefined);
      setEditingLabVersion(undefined);
      setFormCodigoSala('');
      setFormNombreLab('');
      setFormEscuelaId(allEscuelas[0]?.id ?? '');
      setFormPabellon('Pabellón H · Ciudad Universitaria');
      setFormPiso('Piso 1');
      setFormTipoAmbiente('LABORATORIO');
      setFormCapacidad(30);
      setFormMultidisciplinario(false);
      setFormActivo(true);
    }
    setDialogVisible(true);
  };

  const handleTipoAmbienteRadio = (e: RadioButtonChangeEvent) => {
    const nextTipo = e.value as TipoAmbienteCode;
    setIsDirty(true);
    setFormTipoAmbiente(nextTipo);
    if (nextTipo === 'DEPOSITO') {
      setFormCapacidad(0);
    } else if (formCapacidad === 0) {
      setFormCapacidad(30);
    }
  };

  const intentarCerrarDialog = () => {
    if (isSubmitting) return;
    if (!isDirty) {
      setDialogVisible(false);
      return;
    }
    confirmDialog({
      header: 'Descartar cambios en sala',
      message: 'Hay cambios sin guardar en el formulario del ambiente. ¿Deseas descartarlos?',
      icon: primeIcon('pi pi-exclamation-triangle'),
      acceptLabel: 'Descartar Cambios',
      rejectLabel: 'Continuar Editando',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: () => {
        setIsDirty(false);
        setDialogVisible(false);
      }
    });
  };

  const handleGuardarAmbiente = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errs: Record<string, string> = {};
    if (!/^[A-Z0-9-]{3,10}$/.test(formCodigoSala.trim().toUpperCase())) {
      errs.codigo_sala = 'Código alfanumérico en mayúsculas de 3 a 10 caracteres.';
    }
    if (formNombreLab.trim().length < 3) {
      errs.nombre_lab = 'Ingresa un nombre válido (mínimo 3 caracteres).';
    }
    if (!formEscuelaId) {
      errs.escuela_id = 'Selecciona una escuela profesional.';
    }
    if (formTipoAmbiente === 'DEPOSITO' && formCapacidad !== 0) {
      errs.capacidad_puestos = 'Un DEPOSITO debe tener estrictamente 0 puestos (RN-ORG-09).';
    }
    if (formTipoAmbiente === 'LABORATORIO' && formCapacidad <= 0) {
      errs.capacidad_puestos = 'Un LABORATORIO debe tener capacidad mayor a 0 puestos.';
    }
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSubmitting(true);
    try {
      const saved = await identityAdapter.guardarLaboratorio({
        id: editingLabId,
        escuela_id: formEscuelaId,
        codigo_sala: formCodigoSala.toUpperCase(),
        nombre_lab: formNombreLab,
        pabellon: formPabellon,
        piso: formPiso,
        tipo_ambiente: formTipoAmbiente,
        capacidad_puestos: formTipoAmbiente === 'DEPOSITO' ? 0 : formCapacidad,
        es_multidisciplinario: formMultidisciplinario,
        esta_activo: formActivo,
        ifMatchVersion: editingLabVersion
      });
      setLastSelectedLabId(saved.id);
      toastRef.current?.show({
        severity: 'success',
        summary: editingLabId ? 'Ambiente actualizado' : 'Ambiente registrado',
        detail: `${saved.codigo_sala} (${saved.tipo_ambiente} · ${saved.capacidad_puestos} puestos)`,
        life: 4500
      });
      setIsDirty(false);
      setDialogVisible(false);
      await cargarDirectorio('ideal');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar ambiente.';
      toastRef.current?.show({
        severity: 'error',
        summary: 'Error al guardar sala',
        detail: msg,
        sticky: true
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasActiveFilters = Boolean(
    facultadFilterId || tipoAmbienteFilter !== 'TODOS' || debouncedSearch.trim().length > 0
  );

  const pagedLabs = useMemo(
    () => laboratorios.slice(first, first + rows),
    [laboratorios, first, rows]
  );

  const handlePageChange = (e: PaginatorPageChangeEvent) => {
    setFirst(e.first);
    setRows(e.rows);
  };

  // CMP-002: LabFilterToolbar
  const toolbarStart = (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 w-full">
      <div className="w-full lg:w-72">
        <FloatLabel>
          <InputText
            id="labs-search"
            value={searchInput}
            maxLength={100}
            invalid={Boolean(searchError)}
            onChange={(e) => {
              const val = e.target.value;
              setSearchInput(val);
              if (searchTouched || searchError) {
                setSearchError(validateSearch(val));
              }
            }}
            onBlur={() => {
              setSearchTouched(true);
              setSearchError(validateSearch(searchInput));
            }}
            className="w-full min-h-[44px] text-base"
          />
          <label htmlFor="labs-search">Buscar sala, código o pabellón...</label>
        </FloatLabel>
        {searchError && (
          <small role="alert" className="block mt-1 text-xs text-utility-error font-medium">
            {searchError}
          </small>
        )}
      </div>

      <div className="w-full lg:w-64">
        <label htmlFor="labs-facultad-dropdown" className="sr-only">
          Filtrar por facultad dentro de tu ámbito
        </label>
        <Dropdown
          inputId="labs-facultad-dropdown"
          value={facultadFilterId}
          options={facultadesDisponibles}
          optionLabel="nombre"
          optionValue="id"
          filter
          showClear
          placeholder="Facultades en ámbito"
          onChange={(e: DropdownChangeEvent) => {
            setFacultadFilterId((e.value as string | null) ?? null);
            setFirst(0);
          }}
          className="w-full min-h-[44px] text-base"
        />
      </div>

      <div className="flex items-center">
        <SelectButton
          value={tipoAmbienteFilter}
          options={TIPO_AMBIENTE_FILTER_OPTIONS}
          optionLabel="label"
          optionValue="value"
          allowEmpty={false}
          aria-label="Filtrar por tipo de ambiente"
          onChange={(e: SelectButtonChangeEvent) => {
            if (e.value) {
              setTipoAmbienteFilter(e.value as AmbienteFilterType);
              setFirst(0);
            }
          }}
          className="text-xs"
        />
      </div>
    </div>
  );

  const toolbarEnd = (
    <div className="flex flex-wrap items-center gap-2">
      {rolActivo === 'ADMIN' && (
        <Button
          type="button"
          label="Ajustar Ambiente (RN-ORG-09)"
          icon={primeIcon('pi pi-sliders-h')}
          outlined
          severity="secondary"
          onClick={() => abrirModalAjusteAmbiente(laboratorios[0])}
          className="min-h-[44px] text-xs"
        />
      )}
      <Button
        type="button"
        label="Limpiar filtros"
        icon={primeIcon('pi pi-filter-slash')}
        outlined
        severity="secondary"
        disabled={!hasActiveFilters && uiMode === 'ideal'}
        onClick={handleLimpiarFiltros}
        className="min-h-[44px] text-xs"
      />
    </div>
  );

  // CMP-003: Renderizado de cada tarjeta en DataView
  const renderLabCard = (lab: LaboratorioDTO) => {
    const isDeposito = lab.tipo_ambiente === 'DEPOSITO';
    const pctOperativo =
      !isDeposito && lab.capacidad_puestos > 0
        ? Math.round((lab.puestos_operativos / lab.capacidad_puestos) * 100)
        : 0;

    return (
      <div key={lab.id} className="p-2">
        <Card
          className={`h-full rounded-2xl border transition-shadow hover:shadow-md ${
            lab.id === lastSelectedLabId
              ? 'border-brand-primary bg-soft'
              : 'border-border bg-card'
          }`}
          pt={{
            body: { className: 'p-5 flex flex-col justify-between h-full gap-4' },
            content: { className: 'p-0 space-y-4' }
          }}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-lg bg-accent px-2.5 py-1 font-mono text-xs font-bold text-accent-foreground tabular-nums">
                {lab.codigo_sala}
              </span>
              <div className="flex items-center gap-1.5">
                {lab.es_multidisciplinario && (
                  <Tag value="Multidisciplinario" severity="warning" className="text-xs" />
                )}
                <Tag
                  value={isDeposito ? '0 puestos · Depósito' : 'LABORATORIO'}
                  severity={isDeposito ? 'secondary' : 'info'}
                  className="text-xs"
                />
              </div>
            </div>

            <div>
              <h2
                data-pr-tooltip={lab.nombre_lab}
                className="labs-tooltip-target text-base font-bold text-foreground truncate m-0"
              >
                {lab.nombre_lab}
              </h2>
              <p
                data-pr-tooltip={`${lab.facultad_nombre} · ${lab.escuela_nombre}`}
                className="labs-tooltip-target text-xs text-muted-foreground truncate mt-1 mb-0"
              >
                {lab.facultad_codigo} · {lab.escuela_nombre}
              </p>
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p className="m-0">
                <PrimeIcon name="pi-building" className="w-4 h-4 mr-1.5 text-brand-primary" />
                <span className="font-medium text-foreground">{lab.pabellon}</span> · {lab.piso}
              </p>
              <p className="m-0 truncate">
                <PrimeIcon name="pi-user" className="w-4 h-4 mr-1.5 text-brand-primary" />
                Custodio:{' '}
                <span className="font-medium text-foreground">
                  {lab.custodio_principal_nombre ?? 'Sin custodio principal vigente'}
                </span>
              </p>
            </div>

            {isDeposito ? (
              <div className="rounded-xl border border-border bg-muted/60 p-3 text-xs text-muted-foreground flex items-center justify-between">
                <span>Ambiente de resguardo patrimonial (RN-ORG-09)</span>
                <span className="font-bold text-foreground tabular-nums">
                  {lab.activos_registrados} bienes
                </span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Estaciones operativas</span>
                  <span className="font-bold text-foreground tabular-nums">
                    {lab.puestos_operativos}/{lab.capacidad_puestos} ({pctOperativo}%)
                  </span>
                </div>
                <ProgressBar value={pctOperativo} showValue={false} className="h-2 rounded-full" />
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                label="Mapa 2D"
                icon={primeIcon('pi pi-map')}
                size="small"
                outlined
                severity="secondary"
                disabled={isDeposito}
                aria-label={`Ver mapa 2D de ${lab.codigo_sala}`}
                onClick={() => router.push(`/laboratorios/${lab.id}/mapa`)}
                className="min-h-[40px] text-xs"
              />
              <Button
                type="button"
                label="Estaciones"
                icon={primeIcon('pi pi-desktop')}
                size="small"
                text
                severity="secondary"
                disabled={isDeposito}
                aria-label={`Ver estaciones de trabajo de ${lab.codigo_sala}`}
                onClick={() => router.push(`/laboratorios/${lab.id}/estaciones`)}
                className="min-h-[40px] text-xs"
              />
            </div>

            <div className="flex items-center gap-1">
              {rolActivo === 'ADMIN' && (
                <Button
                  type="button"
                  icon={primeIcon('pi pi-pencil')}
                  size="small"
                  text
                  rounded
                  severity="secondary"
                  aria-label={`Configurar sala ${lab.codigo_sala}`}
                  onClick={() => abrirModalAjusteAmbiente(lab)}
                  className="min-h-[40px] min-w-[40px]"
                />
              )}
              <Button
                type="button"
                label="Resumen"
                icon={primeIcon('pi pi-info-circle')}
                size="small"
                text
                severity="secondary"
                aria-label={`Abrir resumen lateral de ${lab.codigo_sala}`}
                onClick={() => void abrirResumenDrawer(lab)}
                className="min-h-[40px] text-xs font-semibold"
              />
            </div>
          </div>
        </Card>
      </div>
    );
  };

  return (
    <PageShell variant="viewport">
      <Toast ref={toastRef} position="top-right" />
      <Tooltip target=".labs-tooltip-target" />
      <ConfirmDialog />

      {/* CMP-001: PageHeader & ViewSwitch */}
      <div className="shrink-0 flex flex-col gap-4">
        <PageHeader
          title="Directorio de Laboratorios"
          subtitle={`Catálogo operativo de salas de cómputo, laboratorios especializados y depósitos bajo tu ámbito territorial (${rolActivo} · RF-005).`}
          actions={
            <SelectButton
              value={viewMode}
              options={VIEW_OPTIONS}
              optionLabel="label"
              optionValue="value"
              allowEmpty={false}
              itemTemplate={(option: (typeof VIEW_OPTIONS)[number]) => (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                  <PrimeIcon name={option.icon} className="w-4 h-4" />
                  <span>{option.label}</span>
                </span>
              )}
              aria-label="Conmutar entre vista Grilla y vista Tabla"
              onChange={(e: SelectButtonChangeEvent) => {
                if (e.value) {
                  const next = e.value as ViewLayoutMode;
                  setViewMode(next);
                  setRows(next === 'grid' ? 12 : 15);
                  setFirst(0);
                }
              }}
              className="text-xs"
            />
          }
          toolbarRight={
            <div className="flex flex-wrap items-center gap-2">
              {/* Simulador de Ámbito RBAC por rol canónico (RN-SEG-24) */}
              <div className="flex items-center gap-1.5 bg-card px-2.5 py-1 rounded-xl border border-border">
                <label htmlFor="labs-role-sim" className="text-xs font-medium text-muted-foreground">
                  Ámbito Rol:
                </label>
                <Dropdown
                  inputId="labs-role-sim"
                  value={rolActivo}
                  options={CANONICAL_ROLES_CATALOG.map((r) => ({
                    label: r.codigo_rol,
                    value: r.codigo_rol
                  }))}
                  onChange={(e: DropdownChangeEvent) => {
                    setRolActivo(e.value as CanonicalRoleCode);
                    setFirst(0);
                  }}
                  className="text-xs min-h-[34px]"
                />
              </div>

              {/* Simulador de los 5 estados UI */}
              <div
                role="group"
                aria-label="Simulador de estados UI del directorio de laboratorios"
                className="flex flex-wrap items-center gap-1 bg-muted p-1 rounded-xl border border-border"
              >
                {(
                  [
                    { id: 'ideal', label: 'Ideal' },
                    { id: 'loading', label: 'Loading' },
                    { id: 'empty-first-use', label: 'Empty' },
                    { id: 'error', label: 'Error' }
                  ] as const
                ).map((st) => (
                  <Button
                    key={st.id}
                    type="button"
                    size="small"
                    text={uiMode !== st.id}
                    outlined={uiMode === st.id}
                    severity="secondary"
                    label={st.label}
                    className="min-h-[32px] px-2 py-0.5 text-xs"
                    onClick={() => {
                      setUiMode(st.id);
                      void cargarDirectorio(st.id);
                    }}
                  />
                ))}
              </div>
            </div>
          }
        />

        {/* CMP-002: LabFilterToolbar */}
        <Toolbar
          start={toolbarStart}
          end={toolbarEnd}
          className="rounded-2xl border border-border bg-card p-3 shadow-sm"
        />
      </div>

      {/* CMP-003, CMP-004 & CMP-006: Cuerpo del Catálogo con Vista Fija */}
      <div className="flex-1 min-h-0 flex flex-col">
        {isLoading ? (
          <div
            aria-busy="true"
            aria-live="polite"
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 overflow-y-auto pr-1"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-border bg-card p-5 space-y-4"
              >
                <div className="flex justify-between">
                  <Skeleton width="4.5rem" height="1.5rem" borderRadius="8px" />
                  <Skeleton width="6.5rem" height="1.5rem" borderRadius="8px" />
                </div>
                <Skeleton width="85%" height="1.5rem" borderRadius="8px" />
                <Skeleton width="60%" height="1rem" borderRadius="8px" />
                <Skeleton width="100%" height="0.75rem" borderRadius="8px" />
                <div className="flex justify-between pt-2">
                  <Skeleton width="5.5rem" height="2.25rem" borderRadius="8px" />
                  <Skeleton width="5.5rem" height="2.25rem" borderRadius="8px" />
                </div>
              </div>
            ))}
          </div>
        ) : errorState ? (
          <div
            role="alert"
            aria-live="assertive"
            className="rounded-2xl border border-destructive/40 bg-card p-6 shadow-sm space-y-4"
          >
            <Message
              severity="error"
              className="w-full justify-start"
              text={`${errorState.message} — Trace ID: ${errorState.traceId}`}
            />
            <div className="flex justify-end">
              <Button
                type="button"
                label="Reintentar"
                icon={primeIcon('pi pi-refresh')}
                outlined
                severity="secondary"
                className="min-h-[44px]"
                onClick={() => {
                  setUiMode('ideal');
                  void cargarDirectorio('ideal');
                }}
              />
            </div>
          </div>
        ) : laboratorios.length === 0 ? (
          <div
            aria-live="polite"
            className="rounded-2xl border border-border bg-card p-8 text-center space-y-4 shadow-sm"
          >
            {hasActiveFilters ? (
              <>
                <Message
                  severity="info"
                  className="w-full justify-center"
                  text="No se encontraron salas con los filtros aplicados."
                />
                <div>
                  <Button
                    type="button"
                    label="Limpiar filtros"
                    icon={primeIcon('pi pi-filter-slash')}
                    outlined
                    severity="secondary"
                    className="min-h-[44px]"
                    onClick={handleLimpiarFiltros}
                  />
                </div>
              </>
            ) : (
              <Message
                severity="info"
                className="w-full justify-center"
                text="No tienes laboratorios asignados bajo tu ámbito. Contacta al administrador OTIC si requieres acceso."
              />
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 overflow-y-auto pr-1">
              <DataView
                value={pagedLabs}
                dataKey="id"
                layout={isMobileView ? 'list' : 'grid'}
                itemTemplate={(lab: LaboratorioDTO) => renderLabCard(lab)}
                emptyMessage="Sin salas disponibles."
                pt={{
                  content: { className: 'bg-transparent border-0 p-0' },
                  grid: {
                    className: 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 m-0'
                  }
                }}
              />
            </div>
            <Paginator
              first={first}
              rows={rows}
              totalRecords={laboratorios.length}
              rowsPerPageOptions={[12, 24, 48]}
              onPageChange={handlePageChange}
              template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
              currentPageReportTemplate="Mostrando {first}–{last} de {totalRecords} salas"
              className="shrink-0 mt-3 rounded-2xl border border-border bg-card px-4 py-2 text-xs"
            />
          </div>
        ) : (
          /* CMP-004: LabAuditTable (DataTable + Column + Paginator con cabecera fija y acciones frozen) */
          <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            <DataTable
              value={pagedLabs}
              dataKey="id"
              scrollable
              scrollHeight="flex"
              stripedRows
              sortMode="single"
              emptyMessage="Sin salas en el ámbito actual."
              rowClassName={(row: LaboratorioDTO) => ({
                'bg-accent/50': row.id === lastSelectedLabId
              })}
              className="flex-1 text-sm"
            >
              <Column
                field="codigo_sala"
                header="Código"
                sortable
                body={(row: LaboratorioDTO) => (
                  <span className="font-mono font-bold text-brand-primary tabular-nums">
                    {row.codigo_sala}
                  </span>
                )}
                style={{ minWidth: '120px' }}
              />
              <Column
                field="nombre_lab"
                header="Ambiente / Laboratorio"
                sortable
                body={(row: LaboratorioDTO) => (
                  <div>
                    <span
                      data-pr-tooltip={row.nombre_lab}
                      className="labs-tooltip-target font-semibold text-foreground block truncate max-w-xs"
                    >
                      {row.nombre_lab}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {row.facultad_codigo} · {row.escuela_nombre}
                    </span>
                  </div>
                )}
                style={{ minWidth: '260px' }}
              />
              <Column
                field="pabellon"
                header="Ubicación"
                sortable
                body={(row: LaboratorioDTO) => (
                  <span className="text-xs">
                    {row.pabellon} ({row.piso})
                  </span>
                )}
                style={{ minWidth: '190px' }}
              />
              <Column
                field="tipo_ambiente"
                header="Tipo"
                sortable
                body={(row: LaboratorioDTO) => (
                  <Tag
                    value={row.tipo_ambiente === 'DEPOSITO' ? 'DEPOSITO (0)' : 'LABORATORIO'}
                    severity={row.tipo_ambiente === 'DEPOSITO' ? 'secondary' : 'info'}
                  />
                )}
                style={{ minWidth: '150px' }}
              />
              <Column
                field="capacidad_puestos"
                header="Puestos Operativos"
                sortable
                bodyClassName="text-right tabular-nums"
                headerClassName="text-right"
                body={(row: LaboratorioDTO) =>
                  row.tipo_ambiente === 'DEPOSITO' ? (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      0 puestos · Depósito
                    </span>
                  ) : (
                    <span className="font-semibold tabular-nums">
                      {row.puestos_operativos} / {row.capacidad_puestos}
                    </span>
                  )
                }
                style={{ minWidth: '160px' }}
              />
              <Column
                field="custodio_principal_nombre"
                header="Custodio Principal"
                body={(row: LaboratorioDTO) => (
                  <span className="text-xs block truncate max-w-[180px]">
                    {row.custodio_principal_nombre ?? 'Sin custodio'}
                  </span>
                )}
                style={{ minWidth: '180px' }}
              />
              <Column
                header="Acciones"
                frozen
                alignFrozen="right"
                body={(row: LaboratorioDTO) => (
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      icon={primeIcon('pi pi-map')}
                      text
                      rounded
                      severity="secondary"
                      disabled={row.tipo_ambiente === 'DEPOSITO'}
                      aria-label={`Ver mapa 2D de ${row.codigo_sala}`}
                      className="min-h-[44px] min-w-[44px]"
                      onClick={() => router.push(`/laboratorios/${row.id}/mapa`)}
                    />
                    <Button
                      type="button"
                      icon={primeIcon('pi pi-desktop')}
                      text
                      rounded
                      severity="secondary"
                      disabled={row.tipo_ambiente === 'DEPOSITO'}
                      aria-label={`Ver estaciones de ${row.codigo_sala}`}
                      className="min-h-[44px] min-w-[44px]"
                      onClick={() => router.push(`/laboratorios/${row.id}/estaciones`)}
                    />
                    {rolActivo === 'ADMIN' && (
                      <Button
                        type="button"
                        icon={primeIcon('pi pi-pencil')}
                        text
                        rounded
                        severity="secondary"
                        aria-label={`Editar sala ${row.codigo_sala}`}
                        className="min-h-[44px] min-w-[44px]"
                        onClick={() => abrirModalAjusteAmbiente(row)}
                      />
                    )}
                    <Button
                      type="button"
                      icon={primeIcon('pi pi-info-circle')}
                      text
                      rounded
                      severity="secondary"
                      aria-label={`Ver resumen de ${row.codigo_sala}`}
                      className="min-h-[44px] min-w-[44px]"
                      onClick={() => void abrirResumenDrawer(row)}
                    />
                  </div>
                )}
                style={{ width: '176px' }}
              />
            </DataTable>

            <Paginator
              first={first}
              rows={rows}
              totalRecords={laboratorios.length}
              rowsPerPageOptions={[15, 30, 50]}
              onPageChange={handlePageChange}
              template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
              currentPageReportTemplate="{first}–{last} de {totalRecords} salas"
              className="shrink-0 border-t border-border bg-card px-4 py-2 text-xs"
            />
          </div>
        )}
      </div>

      {/* CMP-005: LabSummaryDrawer (Sidebar derecho con resumen detallado) */}
      <Sidebar
        visible={drawerVisible}
        position="right"
        onHide={() => setDrawerVisible(false)}
        ariaCloseLabel="Cerrar resumen de laboratorio"
        className="w-full sm:w-[420px]"
        header={
          <div className="flex items-center gap-2">
            <PrimeIcon name="pi-server" className="w-4 h-4 text-brand-primary" />
            <span className="font-bold text-base">
              Resumen Operativo de Sala
            </span>
          </div>
        }
      >
        {drawerLoading || !selectedSummary ? (
          <div aria-busy="true" className="space-y-4 pt-2">
            <Skeleton width="50%" height="1.5rem" />
            <Skeleton width="90%" height="2rem" />
            <Skeleton width="100%" height="5rem" />
            <Skeleton width="100%" height="5rem" />
          </div>
        ) : (
          <div className="space-y-5 pt-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-sm text-brand-primary">
                  {selectedSummary.laboratorio.codigo_sala}
                </span>
                <Tag
                  value={
                    selectedSummary.laboratorio.tipo_ambiente === 'DEPOSITO'
                      ? '0 puestos · Depósito'
                      : 'LABORATORIO'
                  }
                  severity={
                    selectedSummary.laboratorio.tipo_ambiente === 'DEPOSITO'
                      ? 'secondary'
                      : 'info'
                  }
                />
              </div>
              <h3 className="text-lg font-bold text-foreground m-0">
                {selectedSummary.laboratorio.nombre_lab}
              </h3>
              <p className="text-xs text-muted-foreground m-0">
                {selectedSummary.laboratorio.facultad_nombre} ·{' '}
                {selectedSummary.laboratorio.escuela_nombre}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-soft p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Ubicación:</span>
                <span className="font-semibold text-foreground">
                  {selectedSummary.laboratorio.pabellon} ({selectedSummary.laboratorio.piso})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Custodio principal:</span>
                <span className="font-semibold text-foreground">
                  {selectedSummary.laboratorio.custodio_principal_nombre ?? 'Sin designación'}
                </span>
              </div>
              {selectedSummary.documento_designacion_vigente && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Resolución:</span>
                  <span className="font-mono text-foreground">
                    {selectedSummary.documento_designacion_vigente}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Bienes registrados:</span>
                <span className="font-bold text-foreground tabular-nums">
                  {selectedSummary.laboratorio.activos_registrados} activos
                </span>
              </div>
            </div>

            {selectedSummary.laboratorio.tipo_ambiente !== 'DEPOSITO' && (
              <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold">Disponibilidad de Estaciones</span>
                  <span className="font-bold tabular-nums">
                    {selectedSummary.puestos_disponibles}/
                    {selectedSummary.laboratorio.capacidad_puestos}
                  </span>
                </div>
                <ProgressBar
                  value={
                    selectedSummary.laboratorio.capacidad_puestos > 0
                      ? Math.round(
                          (selectedSummary.puestos_disponibles /
                            selectedSummary.laboratorio.capacidad_puestos) *
                            100
                        )
                      : 0
                  }
                  showValue
                />
                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div className="rounded-lg bg-muted p-2.5">
                    <span className="text-muted-foreground block">En mantenimiento</span>
                    <strong className="text-sm tabular-nums">
                      {selectedSummary.puestos_en_mantenimiento}
                    </strong>
                  </div>
                  <div className="rounded-lg bg-muted p-2.5">
                    <span className="text-muted-foreground block">Tickets abiertos</span>
                    <strong className="text-sm tabular-nums">
                      {selectedSummary.incidencias_abiertas}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-2">
              {/* Único Button primario dentro del Drawer */}
              <Button
                type="button"
                label="Ver Mapa 2D"
                icon={primeIcon('pi pi-map')}
                disabled={selectedSummary.laboratorio.tipo_ambiente === 'DEPOSITO'}
                onClick={() =>
                  router.push(`/laboratorios/${selectedSummary.laboratorio.id}/mapa`)
                }
                className="w-full min-h-[44px] font-semibold"
              />
              <Button
                type="button"
                label="Ver Estaciones de Trabajo"
                icon={primeIcon('pi pi-desktop')}
                outlined
                severity="secondary"
                disabled={selectedSummary.laboratorio.tipo_ambiente === 'DEPOSITO'}
                onClick={() =>
                  router.push(`/laboratorios/${selectedSummary.laboratorio.id}/estaciones`)
                }
                className="w-full min-h-[44px]"
              />
              <Button
                type="button"
                label="Ver Inventario de Activos"
                icon={primeIcon('pi pi-box')}
                text
                severity="secondary"
                onClick={() =>
                  router.push(`/activos?laboratorioId=${selectedSummary.laboratorio.id}`)
                }
                className="w-full min-h-[44px]"
              />
            </div>
          </div>
        )}
      </Sidebar>

      {/* Dialog con dismissableMask={false} y RadioButton para tipo_ambiente haciendo cumplir DEPOSITO = 0 (RN-ORG-09) */}
      <Dialog
        visible={dialogVisible}
        modal
        dismissableMask={false}
        closable
        closeOnEscape
        onHide={intentarCerrarDialog}
        header={
          editingLabId
            ? `Configuración Rápida de Sala ${formCodigoSala} (RN-ORG-09)`
            : 'Registrar Ambiente de Laboratorio / Depósito (RN-ORG-09)'
        }
        className="w-[95vw] max-w-[540px]"
      >
        <form onSubmit={handleGuardarAmbiente} noValidate className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="lab-dlg-codigo" className="block text-xs font-semibold mb-1">
                Código de Sala (RN-ORG-05) *
              </label>
              <InputText
                id="lab-dlg-codigo"
                value={formCodigoSala}
                disabled={Boolean(editingLabId)}
                readOnly={Boolean(editingLabId)}
                onChange={(e) => {
                  setIsDirty(true);
                  setFormCodigoSala(e.target.value.toUpperCase());
                }}
                invalid={Boolean(formErrors.codigo_sala)}
                className="w-full min-h-[44px] font-mono text-base"
              />
              {formErrors.codigo_sala && (
                <small role="alert" className="block mt-1 text-xs text-utility-error">
                  {formErrors.codigo_sala}
                </small>
              )}
            </div>
            <div>
              <label htmlFor="lab-dlg-piso" className="block text-xs font-semibold mb-1">
                Piso / Nivel *
              </label>
              <InputText
                id="lab-dlg-piso"
                value={formPiso}
                onChange={(e) => {
                  setIsDirty(true);
                  setFormPiso(e.target.value);
                }}
                className="w-full min-h-[44px] text-base"
              />
            </div>
          </div>

          <div>
            <label htmlFor="lab-dlg-nombre" className="block text-xs font-semibold mb-1">
              Nombre del Ambiente *
            </label>
            <InputText
              id="lab-dlg-nombre"
              value={formNombreLab}
              onChange={(e) => {
                setIsDirty(true);
                setFormNombreLab(e.target.value);
              }}
              invalid={Boolean(formErrors.nombre_lab)}
              className="w-full min-h-[44px] text-base"
            />
            {formErrors.nombre_lab && (
              <small role="alert" className="block mt-1 text-xs text-utility-error">
                {formErrors.nombre_lab}
              </small>
            )}
          </div>

          <div>
            <label htmlFor="lab-dlg-escuela" className="block text-xs font-semibold mb-1">
              Escuela Profesional *
            </label>
            <Dropdown
              inputId="lab-dlg-escuela"
              value={formEscuelaId}
              options={allEscuelas}
              optionLabel="nombre"
              optionValue="id"
              filter
              onChange={(e: DropdownChangeEvent) => {
                setIsDirty(true);
                setFormEscuelaId(String(e.value ?? ''));
              }}
              className="w-full min-h-[44px] text-base"
            />
          </div>

          {/* RadioButton para tipo_ambiente haciendo cumplir DEPOSITO = 0 puestos (RN-ORG-09) */}
          <fieldset className="rounded-xl border border-border p-3.5 space-y-2">
            <legend className="text-xs font-semibold px-1">
              Tipo de Ambiente (`tipo_ambiente` · RN-ORG-09) *
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center gap-2 min-h-[44px]">
                <RadioButton
                  inputId="labs-radio-lab"
                  name="labs_tipo_ambiente"
                  value="LABORATORIO"
                  checked={formTipoAmbiente === 'LABORATORIO'}
                  onChange={handleTipoAmbienteRadio}
                />
                <label htmlFor="labs-radio-lab" className="text-xs font-medium cursor-pointer">
                  <strong>LABORATORIO</strong> (Con estaciones)
                </label>
              </div>
              <div className="flex items-center gap-2 min-h-[44px]">
                <RadioButton
                  inputId="labs-radio-dep"
                  name="labs_tipo_ambiente"
                  value="DEPOSITO"
                  checked={formTipoAmbiente === 'DEPOSITO'}
                  onChange={handleTipoAmbienteRadio}
                />
                <label htmlFor="labs-radio-dep" className="text-xs font-medium cursor-pointer">
                  <strong>DEPOSITO</strong> (0 puestos RN-ORG-09)
                </label>
              </div>
            </div>
          </fieldset>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label htmlFor="lab-dlg-cap" className="block text-xs font-semibold mb-1">
                Capacidad de Puestos *
              </label>
              <InputNumber
                inputId="lab-dlg-cap"
                value={formTipoAmbiente === 'DEPOSITO' ? 0 : formCapacidad}
                min={0}
                max={500}
                useGrouping={false}
                disabled={formTipoAmbiente === 'DEPOSITO'}
                onValueChange={(e: InputNumberValueChangeEvent) => {
                  setIsDirty(true);
                  setFormCapacidad(
                    formTipoAmbiente === 'DEPOSITO' ? 0 : Number(e.value ?? 0)
                  );
                }}
                className="w-full"
                inputClassName="w-full min-h-[44px] text-base tabular-nums"
              />
              {formTipoAmbiente === 'DEPOSITO' && (
                <small className="block mt-1 text-xs text-muted-foreground">
                  Fijado en 0 puestos para DEPOSITO (RN-ORG-09).
                </small>
              )}
              {formErrors.capacidad_puestos && (
                <small role="alert" className="block mt-1 text-xs text-utility-error">
                  {formErrors.capacidad_puestos}
                </small>
              )}
            </div>

            <div className="pt-3 flex items-center gap-2 min-h-[44px]">
              <Checkbox
                inputId="lab-dlg-multi"
                checked={formMultidisciplinario}
                onChange={(e: CheckboxChangeEvent) => {
                  setIsDirty(true);
                  setFormMultidisciplinario(Boolean(e.checked));
                }}
              />
              <label htmlFor="lab-dlg-multi" className="text-xs cursor-pointer">
                Sala multidisciplinaria
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              label="Cancelar"
              outlined
              severity="secondary"
              disabled={isSubmitting}
              onClick={intentarCerrarDialog}
              className="min-h-[44px] px-4 text-sm"
            />
            <Button
              type="submit"
              label="Guardar Sala"
              icon={primeIcon('pi pi-check')}
              loading={isSubmitting}
              disabled={isSubmitting}
              className="min-h-[44px] px-5 text-sm font-semibold"
            />
          </div>
        </form>
      </Dialog>
    </PageShell>
  );
}
