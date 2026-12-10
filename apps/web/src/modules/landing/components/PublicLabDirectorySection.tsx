'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CircleAlert,
  FlaskConical,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  X
} from 'lucide-react';
import { InputText } from 'primereact/inputtext';
import { Dropdown, type DropdownChangeEvent } from 'primereact/dropdown';
import { Paginator, type PaginatorPageChangeEvent } from 'primereact/paginator';
import { Skeleton } from 'primereact/skeleton';
import { Tooltip } from 'primereact/tooltip';
import {
  publicPortalAdapter,
  PublicPortalAdapterError,
  type PublicFacultyOptionDTO,
  type PublicLabSummaryDTO,
  type PublicPortalStatsDTO,
  type PublicUiSimulationMode
} from '../adapters/public-portal.adapter';
import d from './directory.module.css';

export interface PublicLabDirectorySectionProps {
  contactEmail: string;
}

/** Simulador de estados UI (Frontend-First): solo fuera de producción. */
const SHOW_STATE_SIMULATOR = process.env.NODE_ENV !== 'production';

const SIMULATED_STATES = [
  { id: 'ideal', label: 'Ideal' },
  { id: 'loading', label: 'Cargando' },
  { id: 'empty-first-use', label: 'Vacío' },
  { id: 'error', label: 'Error' }
] as const;

/**
 * Sección pública «Directorio de laboratorios» del landing (SCR-001 `/`, CMP-001..CMP-005 de
 * `docs/frontend/pantallas/home/01_frontend.md`). Mismo lenguaje visual que el resto del landing
 * (`directory.module.css`). Conserva los 5 estados UI (Ideal, Cargando, Vacío, Sin resultados y
 * Error con código de rastreo), el debounce de 300 ms y la validación del término de búsqueda.
 */
export function PublicLabDirectorySection({ contactEmail }: PublicLabDirectorySectionProps) {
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
  const rows = 9;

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

  const renderLabCard = (lab: PublicLabSummaryDTO) => {
    const isDeposito = lab.tipo_ambiente === 'DEPOSITO';
    const ocupacion =
      lab.capacidad_puestos > 0
        ? Math.min(100, Math.round((lab.puestos_operativos / lab.capacidad_puestos) * 100))
        : 0;

    return (
      <li key={lab.id}>
        <article className={d.card} aria-labelledby={`lab-title-${lab.id}`}>
          <div className={d.cardTop}>
            <span className={d.code}>{lab.codigo_sala}</span>
            <span className={d.pills}>
              {lab.es_multidisciplinario && (
                <span className={`${d.pill} ${d.pillMulti}`}>Multidisciplinario</span>
              )}
              <span className={isDeposito ? `${d.pill} ${d.pillDeposit}` : d.pill}>
                {isDeposito ? 'Depósito' : 'Laboratorio'}
              </span>
            </span>
          </div>

          <div>
            <h3
              id={`lab-title-${lab.id}`}
              data-pr-tooltip={lab.nombre_lab}
              data-pr-position="top"
              className={`lab-tooltip-target ${d.cardTitle}`}
            >
              {lab.nombre_lab}
            </h3>
            <p
              data-pr-tooltip={`${lab.facultad_nombre} · ${lab.escuela_nombre}`}
              data-pr-position="bottom"
              className={`lab-tooltip-target ${d.cardMeta}`}
            >
              {lab.facultad_codigo} · {lab.escuela_nombre}
            </p>
          </div>

          <div className={d.cardFoot}>
            <div className={d.cardFootRow}>
              <span>
                {lab.pabellon} · {lab.piso}
              </span>
              {isDeposito ? (
                <span>Ambiente de resguardo</span>
              ) : (
                <strong>
                  {lab.puestos_operativos}/{lab.capacidad_puestos} puestos
                </strong>
              )}
            </div>
            {!isDeposito && (
              <div
                className={d.meter}
                role="img"
                aria-label={`${ocupacion} % de puestos operativos`}
              >
                <span style={{ width: `${ocupacion}%` }} />
              </div>
            )}
          </div>
        </article>
      </li>
    );
  };

  return (
    <section
      id="directorio-publico"
      aria-labelledby="directorio-publico-heading"
      className={d.section}
    >
      <Tooltip target=".lab-tooltip-target" />

      <div className={d.head}>
        <div className={d.headText}>
          <span className={d.tag}>
            UNSCH Labs <b>Directorio</b>
          </span>
          <h2 id="directorio-publico-heading">Encuentra el laboratorio que necesitas.</h2>
          <p className={d.lead}>
            Salas de cómputo, laboratorios especializados y ambientes de resguardo activos de cada
            facultad, con su ubicación y capacidad.
          </p>
        </div>
        <div className={d.headActions}>
          <Link href="/qr/UNSCH-LA18-PC01" className={d.pillSecondary}>
            <QrCode size={17} aria-hidden="true" />
            Consultar ficha QR
          </Link>
          <Link href="/login" className={d.pillPrimary}>
            Ingresar al sistema
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* CMP-002: bento de indicadores */}
      {isLoading ? (
        <div className={d.bento} aria-busy="true" aria-label="Cargando indicadores del directorio">
          <Skeleton height="230px" borderRadius="24px" className="w-full" />
          <Skeleton height="230px" borderRadius="24px" className="w-full" />
          <Skeleton height="230px" borderRadius="24px" className="w-full" />
          <Skeleton height="230px" borderRadius="24px" className="w-full" />
        </div>
      ) : (
        stats &&
        !errorState && (
          <div className={d.bento}>
            <div className={d.feature}>
              <span>Información verificable</span>
              <strong>
                Cada equipo con su
                <br />
                código QR institucional.
              </strong>
              <ul>
                <li>
                  <ShieldCheck size={16} aria-hidden="true" />
                  Solo datos públicos, sin información sensible
                </li>
                <li>
                  <FlaskConical size={16} aria-hidden="true" />
                  Disponibilidad operativa: {stats.disponibilidad_promedio_pct} %
                </li>
              </ul>
            </div>
            <div className={d.stat}>
              <span className={d.statValue}>{stats.total_facultades_activas}</span>
              <div>
                <p className={d.statLabel}>Facultades</p>
                <p className={d.statHint}>Integradas al directorio</p>
              </div>
            </div>
            <div className={d.stat}>
              <span className={d.statValue}>{stats.total_laboratorios_activos}</span>
              <div>
                <p className={d.statLabel}>Ambientes</p>
                <p className={d.statHint}>Laboratorios y depósitos</p>
              </div>
            </div>
            <div className={d.stat}>
              <span className={d.statValue}>{stats.total_puestos_operativos}</span>
              <div>
                <p className={d.statLabel}>Puestos activos</p>
                <p className={d.statHint}>Estaciones operativas</p>
              </div>
            </div>
          </div>
        )
      )}

      {/* CMP-003: filtros (búsqueda con debounce de 300 ms + facultad) */}
      <div role="search" aria-label="Filtrar directorio de laboratorios" className={d.filters}>
        <div>
          <div className={d.searchField}>
            <label htmlFor="public-lab-search" className="sr-only">
              Buscar por código de sala, nombre o pabellón
            </label>
            <Search size={18} className={d.searchIcon} aria-hidden="true" />
            <InputText
              id="public-lab-search"
              value={terminoInput}
              onChange={handleSearchChange}
              onBlur={handleSearchBlur}
              maxLength={100}
              placeholder="Buscar por código, nombre o pabellón"
              invalid={Boolean(searchError)}
              aria-invalid={Boolean(searchError)}
              aria-describedby={searchError ? 'public-lab-search-error' : undefined}
              className={d.searchInput}
            />
          </div>
          {searchError && (
            <small id="public-lab-search-error" role="alert" className={d.searchError}>
              {searchError}
            </small>
          )}
        </div>

        <div>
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
            className={d.select}
          />
        </div>

        <button
          type="button"
          className={d.clearButton}
          disabled={!hasActiveFilters && uiMode === 'ideal'}
          onClick={handleLimpiarFiltros}
        >
          <X size={16} aria-hidden="true" />
          Limpiar filtros
        </button>
      </div>

      {/* CMP-004 / CMP-005: estados Cargando / Error / Vacío / Ideal */}
      {isLoading ? (
        <ul className={d.grid} aria-busy="true" aria-live="polite">
          {Array.from({ length: 6 }).map((_, idx) => (
            <li key={idx}>
              <div className={d.card}>
                <div className={d.cardTop}>
                  <Skeleton width="5rem" height="1.6rem" borderRadius="10px" />
                  <Skeleton width="6rem" height="1.6rem" borderRadius="99px" />
                </div>
                <Skeleton width="85%" height="1.4rem" borderRadius="8px" />
                <Skeleton width="60%" height="1rem" borderRadius="8px" />
                <Skeleton width="100%" height="2.4rem" borderRadius="8px" />
              </div>
            </li>
          ))}
        </ul>
      ) : errorState ? (
        <div role="alert" aria-live="assertive" className={d.notice}>
          <span className={d.noticeIcon}>
            <CircleAlert size={26} aria-hidden="true" />
          </span>
          <strong>No pudimos cargar el directorio</strong>
          <p>
            {errorState.message} Si el problema continúa, escribe a{' '}
            <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
          </p>
          <span className={d.noticeTrace}>Código de rastreo: {errorState.traceId}</span>
          <button
            type="button"
            className={d.pillPrimary}
            onClick={() => {
              setUiMode('ideal');
              void cargarDirectorio('ideal');
            }}
          >
            <RefreshCw size={16} aria-hidden="true" />
            Reintentar
          </button>
        </div>
      ) : laboratorios.length === 0 ? (
        <div aria-live="polite" className={d.notice}>
          <span className={d.noticeIcon}>
            <FlaskConical size={26} aria-hidden="true" />
          </span>
          {hasActiveFilters ? (
            <>
              <strong>Sin coincidencias</strong>
              <p>No encontramos laboratorios ni salas con los filtros seleccionados.</p>
              <button type="button" className={d.pillSecondary} onClick={handleLimpiarFiltros}>
                <X size={16} aria-hidden="true" />
                Limpiar filtros
              </button>
            </>
          ) : (
            <>
              <strong>Aún no hay laboratorios publicados</strong>
              <p>Pronto encontrarás aquí los espacios de laboratorio de la universidad.</p>
            </>
          )}
        </div>
      ) : (
        <>
          <ul className={d.grid}>{pagedLabs.map(renderLabCard)}</ul>
          {laboratorios.length > rows && (
            <Paginator
              first={first}
              rows={rows}
              totalRecords={laboratorios.length}
              onPageChange={handlePageChange}
              template="PrevPageLink PageLinks NextPageLink CurrentPageReport"
              currentPageReportTemplate="{first}–{last} de {totalRecords} ambientes"
              className={d.pager}
            />
          )}
        </>
      )}

      {SHOW_STATE_SIMULATOR && (
        <div role="group" aria-label="Simulador de estados (solo desarrollo)" className={d.devStates}>
          <span>Simular estado (solo desarrollo):</span>
          {SIMULATED_STATES.map((st) => (
            <button
              key={st.id}
              type="button"
              aria-pressed={uiMode === st.id}
              onClick={() => {
                setUiMode(st.id);
                void cargarDirectorio(st.id);
              }}
            >
              {st.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
