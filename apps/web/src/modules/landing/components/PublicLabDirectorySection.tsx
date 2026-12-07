'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Toolbar } from 'primereact/toolbar';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Tag } from 'primereact/tag';
import { InputText } from 'primereact/inputtext';
import { FloatLabel } from 'primereact/floatlabel';
import { Dropdown, type DropdownChangeEvent } from 'primereact/dropdown';
import { DataView } from 'primereact/dataview';
import { Paginator, type PaginatorPageChangeEvent } from 'primereact/paginator';
import { Skeleton } from 'primereact/skeleton';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import { Tooltip } from 'primereact/tooltip';
import {
  publicPortalAdapter,
  PublicPortalAdapterError,
  type PublicFacultyOptionDTO,
  type PublicLabSummaryDTO,
  type PublicPortalStatsDTO,
  type PublicUiSimulationMode
} from '../adapters/public-portal.adapter';

export interface PublicLabDirectorySectionProps {
  contactEmail: string;
}

/**
 * Sección Pública de Infraestructura y Directorio de Laboratorios (SCR-001 `/`).
 * Implementa CMP-001..CMP-005 de `docs/frontend/pantallas/home/01_frontend.md`
 * con PrimeReact 10.9.9, 5 UI States (Ideal, Loading/Skeleton, Empty first-use y no-results,
 * Error con traceId y Reintentar, Partial/Overflow con Tooltip) y aislamiento estricto de datos.
 */
export function PublicLabDirectorySection({ contactEmail }: PublicLabDirectorySectionProps) {
  const router = useRouter();
  const toastRef = useRef<Toast>(null);

  const [uiMode, setUiMode] = useState<PublicUiSimulationMode>('ideal');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<{ message: string; traceId: string } | null>(null);

  const [facultadFiltro, setFacultadFiltro] = useState<string | null>(null);
  const [terminoInput, setTerminoInput] = useState<string>('');
  const [debouncedTermino, setDebouncedTermino] = useState<string>('');
  const [searchTouched, setSearchTouched] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [stats, setStats] = useState<PublicPortalStatsDTO | null>(null);
  const [facultades, setFacultades] = useState<PublicFacultyOptionDTO[]>([]);
  const [laboratorios, setLaboratorios] = useState<PublicLabSummaryDTO[]>([]);

  const [first, setFirst] = useState<number>(0);
  const [rows] = useState<number>(9);
  const [isMobileView, setIsMobileView] = useState<boolean>(false);

  // Detectar viewport <768px para conmutar DataView layout="list" en móvil vs "grid" en desktop/tablet
  useEffect(() => {
    const checkViewport = () => {
      if (typeof window !== 'undefined') {
        setIsMobileView(window.innerWidth < 768);
      }
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  // Validación de termino_busqueda (máx. 100 caracteres): onBlur primera vez, onChange tras error
  const validateSearch = useCallback((value: string): string | null => {
    if (value.trim().length > 100) {
      return 'El término de búsqueda no puede exceder los 100 caracteres.';
    }
    if (/[<>]/.test(value)) {
      return 'El término de búsqueda contiene caracteres no permitidos.';
    }
    return null;
  }, []);

  // Debounce 300ms para filtrado sin saltos de layout
  useEffect(() => {
    const handle = window.setTimeout(() => {
      const err = validateSearch(terminoInput);
      if (!err) {
        setDebouncedTermino(terminoInput);
        setFirst(0);
      }
    }, 300);
    return () => window.clearTimeout(handle);
  }, [terminoInput, validateSearch]);

  const cargarDirectorio = useCallback(
    async (modeOverride?: PublicUiSimulationMode) => {
      const activeMode = modeOverride ?? uiMode;
      if (activeMode === 'loading') {
        setIsLoading(true);
        setErrorState(null);
        return;
      }

      setIsLoading(true);
      setErrorState(null);

      try {
        const res = await publicPortalAdapter.consultarDirectorioPublico({
          facultad_filtro: facultadFiltro,
          termino_busqueda: debouncedTermino,
          mode: activeMode
        });
        setStats(res.stats);
        setFacultades(res.facultades);
        setLaboratorios(res.laboratorios);
      } catch (err) {
        const traceId = err instanceof PublicPortalAdapterError ? err.traceId : 'TRC-PUB-500';
        const message =
          err instanceof Error
            ? err.message
            : 'Error inesperado al cargar el directorio público de laboratorios.';
        setErrorState({ message, traceId });
        toastRef.current?.show({
          severity: 'error',
          summary: 'Fallo de conexión con el directorio público',
          detail: `${message} (${traceId})`,
          sticky: true
        });
      } finally {
        setIsLoading(false);
      }
    },
    [uiMode, facultadFiltro, debouncedTermino]
  );

  useEffect(() => {
    void cargarDirectorio();
  }, [cargarDirectorio]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTerminoInput(val);
    if (searchTouched || searchError) {
      setSearchError(validateSearch(val));
    }
  };

  const handleSearchBlur = () => {
    setSearchTouched(true);
    setSearchError(validateSearch(terminoInput));
  };

  const handleLimpiarFiltros = () => {
    setFacultadFiltro(null);
    setTerminoInput('');
    setDebouncedTermino('');
    setSearchError(null);
    setFirst(0);
    if (uiMode !== 'ideal') {
      setUiMode('ideal');
    }
  };

  const handlePageChange = (e: PaginatorPageChangeEvent) => {
    setFirst(e.first);
  };

  const pagedLabs = laboratorios.slice(first, first + rows);
  const hasActiveFilters = Boolean(facultadFiltro || debouncedTermino.trim().length > 0);

  // CMP-001: TopNavBar / Barra de Acceso Rápido del Directorio Público
  const toolbarStart = (
    <div className="flex items-center gap-3">
      <span
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-primary text-primary-foreground font-bold text-xs shadow-sm"
        aria-hidden="true"
      >
        UNSCH
      </span>
      <div>
        <p className="text-sm font-bold text-foreground m-0">
          Catálogo Público de Infraestructura · SGL-UNSCH
        </p>
        <p className="text-xs text-muted-foreground m-0">
          Acceso ciudadano sin sesión · Licenciamiento SUNEDU &amp; Acreditación ICACIT
        </p>
      </div>
    </div>
  );

  const toolbarEnd = (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        label="Consultar QR"
        icon="pi pi-qrcode"
        text
        severity="secondary"
        className="min-h-[44px] px-3 text-sm"
        onClick={() => router.push('/qr/UNSCH-LA18-PC01')}
        aria-label="Consultar ficha pública por código QR"
      />
      {/* Único Button primario en la barra de herramientas del directorio */}
      <Button
        type="button"
        label="Ingresar a la Plataforma"
        icon="pi pi-sign-in"
        className="min-h-[44px] px-4 text-sm font-semibold"
        onClick={() => router.push('/login')}
      />
    </div>
  );

  const renderLabItem = (lab: PublicLabSummaryDTO) => {
    const isDeposito = lab.tipo_ambiente === 'DEPOSITO';
    return (
      <div key={lab.id} className="col-12 md:col-6 xl:col-4 p-2">
        <Card
          className="h-full rounded-2xl border border-border bg-card text-card-foreground shadow-sm transition-shadow hover:shadow-md"
          pt={{
            body: { className: 'p-5 flex flex-col justify-between h-full gap-4' },
            content: { className: 'p-0' }
          }}
        >
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-center rounded-lg bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
                {lab.codigo_sala}
              </span>
              <div className="flex items-center gap-1.5">
                {lab.es_multidisciplinario && (
                  <Tag value="Multidisciplinario" severity="info" className="text-xs" />
                )}
                <Tag
                  value={isDeposito ? 'DEPOSITO' : 'LABORATORIO'}
                  severity={isDeposito ? 'secondary' : 'success'}
                  className="text-xs"
                />
              </div>
            </div>

            <div>
              <h3
                id={`lab-title-${lab.id}`}
                data-pr-tooltip={lab.nombre_lab}
                data-pr-position="top"
                className="lab-tooltip-target text-base font-bold text-foreground truncate m-0"
              >
                {lab.nombre_lab}
              </h3>
              <p
                data-pr-tooltip={`${lab.facultad_nombre} · ${lab.escuela_nombre}`}
                data-pr-position="bottom"
                className="lab-tooltip-target text-xs text-muted-foreground truncate mt-1 mb-0"
              >
                {lab.facultad_codigo} · {lab.escuela_nombre}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <div className="truncate pr-2">
              <span className="font-medium text-foreground">{lab.pabellon}</span>
              <span className="mx-1">·</span>
              <span>{lab.piso}</span>
            </div>
            <div className="shrink-0 text-right font-semibold tabular-nums text-foreground">
              {isDeposito ? (
                <span className="text-muted-foreground">0 puestos (Resguardo)</span>
              ) : (
                <span>
                  {lab.puestos_operativos}/{lab.capacidad_puestos} puestos
                </span>
              )}
            </div>
          </div>
        </Card>
      </div>
    );
  };

  return (
    <section
      id="directorio-publico"
      aria-labelledby="directorio-publico-heading"
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8"
    >
      <Toast ref={toastRef} position="top-right" />
      <Tooltip target=".lab-tooltip-target" />

      {/* CMP-001: TopNavBar pública con Toolbar y único Button primario */}
      <header aria-label="Acceso rápido al portal institucional">
        <Toolbar
          start={toolbarStart}
          end={toolbarEnd}
          className="rounded-2xl border border-border bg-soft/95 backdrop-blur-sm px-4 py-3 shadow-sm"
        />
      </header>

      {/* Encabezado semántico y conmutador de verificación de los 5 estados UI */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand-primary mb-1">
            Transparencia Académica UNSCH · Ley N.º 29733
          </span>
          <h2
            id="directorio-publico-heading"
            className="text-2xl sm:text-3xl font-bold text-foreground m-0"
          >
            Directorio Público de Laboratorios y Capacidad Instalada
          </h2>
          <p className="text-sm text-muted-foreground mt-1 mb-0 max-w-3xl">
            Consulta las salas de cómputo, laboratorios especializados y ambientes de resguardo activos por facultad. Datos técnicos reservados conforme a las reglas de seguridad patrimonial RN-ACT-32..34.
          </p>
        </div>

        {/* Selector de estados UI para auditoría Frontend-First */}
        <div
          role="group"
          aria-label="Simulador de estados UI del portal público"
          className="flex flex-wrap items-center gap-1.5 bg-muted p-1.5 rounded-xl border border-border self-start"
        >
          <span className="text-xs font-medium text-muted-foreground px-2">Estado UI:</span>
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
              className="min-h-[36px] px-2.5 py-1 text-xs"
              onClick={() => {
                setUiMode(st.id);
                void cargarDirectorio(st.id);
              }}
            />
          ))}
        </div>
      </div>

      {/* CMP-002: HeroBentoKPIs (Grid 12 cols asimétrico con tabular-nums) */}
      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Cargando indicadores públicos de laboratorios"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          <div className="lg:col-span-7">
            <Skeleton height="180px" borderRadius="16px" className="w-full" />
          </div>
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
            <Skeleton height="52px" borderRadius="16px" className="w-full" />
            <Skeleton height="52px" borderRadius="16px" className="w-full" />
            <Skeleton height="52px" borderRadius="16px" className="w-full" />
          </div>
        </div>
      ) : (
        stats &&
        !errorState && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card
              className="lg:col-span-7 rounded-2xl border border-border bg-soft shadow-sm"
              pt={{ body: { className: 'p-6' }, content: { className: 'p-0' } }}
            >
              <div className="flex flex-col justify-between h-full gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Tag
                    severity="info"
                    value="UNSCH · Licenciamiento SUNEDU / ICACIT"
                    className="text-xs font-semibold"
                  />
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Disponibilidad operativa: {stats.disponibilidad_promedio_pct}%
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-brand-primary m-0">
                    Infraestructura Verificable en Tiempo Real
                  </h3>
                  <p className="text-sm text-muted-foreground mt-2 mb-0">
                    Cada estación y equipo instrumental cuenta con trazabilidad por código QR institucional, bitácora preventiva y mesa de ayuda articulada con la OTIC y la Unidad de Control Patrimonial.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-muted-foreground">
                  <span>
                    <i className="pi pi-shield mr-1.5 text-brand-primary" aria-hidden="true" />
                    Datos públicos anonimizados (RN-ACT-32)
                  </span>
                  <span>
                    <i className="pi pi-check-circle mr-1.5 text-utility-success" aria-hidden="true" />
                    Consulta QR hasta 60 req/min (RN-ACT-34)
                  </span>
                </div>
              </div>
            </Card>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-4">
              <Card
                className="rounded-2xl border border-border bg-card shadow-sm"
                pt={{ body: { className: 'p-4' }, content: { className: 'p-0' } }}
              >
                <p className="text-xs font-medium text-muted-foreground uppercase m-0">
                  Facultades
                </p>
                <p className="text-3xl font-extrabold text-brand-primary mt-2 mb-1 tabular-nums">
                  {stats.total_facultades_activas}
                </p>
                <span className="text-xs text-muted-foreground">Integradas al padrón</span>
              </Card>

              <Card
                className="rounded-2xl border border-border bg-card shadow-sm"
                pt={{ body: { className: 'p-4' }, content: { className: 'p-0' } }}
              >
                <p className="text-xs font-medium text-muted-foreground uppercase m-0">
                  Ambientes
                </p>
                <p className="text-3xl font-extrabold text-brand-primary mt-2 mb-1 tabular-nums">
                  {stats.total_laboratorios_activos}
                </p>
                <span className="text-xs text-muted-foreground">Salas y depósitos</span>
              </Card>

              <Card
                className="rounded-2xl border border-border bg-card shadow-sm"
                pt={{ body: { className: 'p-4' }, content: { className: 'p-0' } }}
              >
                <p className="text-xs font-medium text-muted-foreground uppercase m-0">
                  Puestos Activos
                </p>
                <p className="text-3xl font-extrabold text-brand-primary mt-2 mb-1 tabular-nums">
                  {stats.total_puestos_operativos}
                </p>
                <span className="text-xs text-muted-foreground">Estaciones operativas</span>
              </Card>
            </div>
          </div>
        )
      )}

      {/* CMP-003: PublicLabFilterBar (InputText + FloatLabel + Dropdown con debounce 300ms) */}
      <div
        role="search"
        aria-label="Filtrar directorio público de laboratorios"
        className="rounded-2xl border border-border bg-card p-5 shadow-sm"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-6">
            <FloatLabel>
              <InputText
                id="public-lab-search"
                value={terminoInput}
                onChange={handleSearchChange}
                onBlur={handleSearchBlur}
                maxLength={100}
                invalid={Boolean(searchError)}
                aria-invalid={Boolean(searchError)}
                aria-describedby={searchError ? 'public-lab-search-error' : undefined}
                className="w-full min-h-[44px] text-base"
              />
              <label htmlFor="public-lab-search">
                Buscar por código de sala, nombre o pabellón...
              </label>
            </FloatLabel>
            {searchError && (
              <small
                id="public-lab-search-error"
                role="alert"
                className="block mt-1.5 text-xs text-utility-error font-medium"
              >
                {searchError}
              </small>
            )}
          </div>

          <div className="md:col-span-4">
            <label htmlFor="public-faculty-filter" className="sr-only">
              Filtrar por facultad
            </label>
            <Dropdown
              inputId="public-faculty-filter"
              value={facultadFiltro}
              options={facultades}
              optionLabel="nombre"
              optionValue="id"
              showClear
              filter={facultades.length > 15}
              placeholder="Todas las facultades"
              onChange={(e: DropdownChangeEvent) => {
                setFacultadFiltro((e.value as string | null) ?? null);
                setFirst(0);
              }}
              className="w-full min-h-[44px] text-base"
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <Button
              type="button"
              label="Limpiar filtros"
              icon="pi pi-filter-slash"
              outlined
              severity="secondary"
              disabled={!hasActiveFilters && uiMode === 'ideal'}
              onClick={handleLimpiarFiltros}
              className="w-full min-h-[44px] text-sm"
            />
          </div>
        </div>
      </div>

      {/* CMP-005 & CMP-004: Estados Loading / Error / Empty / Ideal DataView */}
      {isLoading ? (
        <div
          aria-busy="true"
          aria-live="polite"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <div className="flex justify-between">
                <Skeleton width="4rem" height="1.5rem" borderRadius="8px" />
                <Skeleton width="6rem" height="1.5rem" borderRadius="8px" />
              </div>
              <Skeleton width="85%" height="1.5rem" borderRadius="8px" />
              <Skeleton width="65%" height="1rem" borderRadius="8px" />
              <Skeleton width="100%" height="2rem" borderRadius="8px" />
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
            text={`${errorState.message} — Código de rastreo: ${errorState.traceId}`}
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground m-0">
              Si el inconveniente persiste, comunícate con la Oficina de Tecnologías de la Información y Comunicaciones ({contactEmail}).
            </p>
            <Button
              type="button"
              label="Reintentar"
              icon="pi pi-refresh"
              severity="secondary"
              outlined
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
                text="No se encontraron laboratorios ni salas que coincidan con los filtros seleccionados."
              />
              <div>
                <Button
                  type="button"
                  label="Limpiar filtros"
                  icon="pi pi-filter-slash"
                  severity="secondary"
                  outlined
                  className="min-h-[44px]"
                  onClick={handleLimpiarFiltros}
                />
              </div>
            </>
          ) : (
            <Message
              severity="info"
              className="w-full justify-center"
              text="Aún no hay laboratorios publicados en el directorio institucional."
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <DataView
            value={pagedLabs}
            dataKey="id"
            layout={isMobileView ? 'list' : 'grid'}
            itemTemplate={(lab: PublicLabSummaryDTO) => renderLabItem(lab)}
            emptyMessage="Sin resultados para los criterios indicados."
            pt={{
              content: { className: 'bg-transparent border-0 p-0' },
              grid: { className: 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 m-0' }
            }}
          />

          <Paginator
            first={first}
            rows={rows}
            totalRecords={laboratorios.length}
            onPageChange={handlePageChange}
            template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport"
            currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} ambientes públicos"
            className="rounded-2xl border border-border bg-card px-4 py-2 text-xs"
          />
        </div>
      )}
    </section>
  );
}
