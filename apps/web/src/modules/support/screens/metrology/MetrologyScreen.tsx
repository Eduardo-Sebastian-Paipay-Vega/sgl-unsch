'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  FileDown,
  FilePlus2,
  Gauge,
  ListFilter,
  RotateCcw,
  Search
} from 'lucide-react';
import {
  SUPPORT_LABS,
  obtenerSesionSupport,
  type SupportSessionDTO
} from '../../adapters/support-core';
import {
  supportMaintenanceAdapter,
  type InstrumentoMetrologiaDTO,
  type VigenciaMetrologica
} from '../../adapters/support-maintenance.adapter';
import {
  MetrologyVigenciaTag,
  SupportEmptyPanel,
  SupportErrorPanel,
  SupportForbiddenPanel,
  SupportKpiCard,
  SupportKpiSkeleton,
  SupportPageHeader,
  SupportTableSkeleton,
  formatDatePE,
  formatNumPE,
  showSupportErrorToast,
  showSupportSuccessToast,
  useDebouncedValue,
  useOpenRowHighlight
} from '../../shared/support-ui';
import {
  CertificadoMetrologicoDialog,
  RegistrarCalibracionDialog
} from './MetrologyDialogs';
import { PageShell } from '@/shared/components/layout/PageShell';

const VIGENCIA_OPTIONS: { value: VigenciaMetrologica; label: string }[] = [
  { value: 'VIGENTE', label: 'Vigente' },
  { value: 'POR_VENCER', label: 'Próximo a vencer' },
  { value: 'VENCIDO', label: 'Vencido' }
];

export function MetrologyScreen() {
  const toastRef = useRef<Toast | null>(null);
  const [session, setSession] = useState<SupportSessionDTO>(() => obtenerSesionSupport('TECNICO'));

  const [allInstrumentos, setAllInstrumentos] = useState<InstrumentoMetrologiaDTO[]>([]);
  const [instrumentos, setInstrumentos] = useState<InstrumentoMetrologiaDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  // Filtros
  const [searchText, setSearchText] = useState('');
  const debouncedQuery = useDebouncedValue(searchText, 300);
  const [laboratorioId, setLaboratorioId] = useState<string | null>(null);
  const [vigencia, setVigencia] = useState<VigenciaMetrologica | null>(null);

  // Diálogos
  const [calibrarTarget, setCalibrarTarget] = useState<InstrumentoMetrologiaDTO | null>(null);
  const [certificadoTarget, setCertificadoTarget] = useState<InstrumentoMetrologiaDTO | null>(null);

  const { setActiveRowId, rowClassName } = useOpenRowHighlight();

  useEffect(() => {
    setSession(obtenerSesionSupport('TECNICO'));
  }, []);

  const fetchData = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const [filtered, summaryBase] = await Promise.all([
          supportMaintenanceAdapter.listarInstrumentosMetrologia(
            { q: debouncedQuery, laboratorioId, vigencia },
            signal
          ),
          supportMaintenanceAdapter.listarInstrumentosMetrologia({}, signal)
        ]);
        setInstrumentos(filtered);
        setAllInstrumentos(summaryBase);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setError(err);
        showSupportErrorToast(toastRef, err, 'Error al cargar instrumentos de metrología');
      } finally {
        setLoading(false);
      }
    },
    [debouncedQuery, laboratorioId, vigencia]
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchData(controller.signal);
    return () => controller.abort();
  }, [fetchData]);

  const kpiCounts = useMemo(() => {
    let vigentes = 0;
    let porVencer = 0;
    let vencidos = 0;
    for (const item of allInstrumentos) {
      if (item.vigencia === 'VIGENTE') vigentes += 1;
      else if (item.vigencia === 'POR_VENCER') porVencer += 1;
      else if (item.vigencia === 'VENCIDO') vencidos += 1;
    }
    return { vigentes, porVencer, vencidos };
  }, [allInstrumentos]);

  const hasFilters = Boolean(searchText.trim() || laboratorioId || vigencia);

  const clearFilters = () => {
    setSearchText('');
    setLaboratorioId(null);
    setVigencia(null);
  };

  const toggleVigenciaKpi = (target: VigenciaMetrologica) => {
    setVigencia((prev) => (prev === target ? null : target));
  };

  const handleOpenCalibrar = (row: InstrumentoMetrologiaDTO) => {
    setActiveRowId(row.id);
    setCalibrarTarget(row);
  };

  const handleOpenCertificado = (row: InstrumentoMetrologiaDTO) => {
    setActiveRowId(row.id);
    setCertificadoTarget(row);
  };

  const handleDownloadCert = (row: InstrumentoMetrologiaDTO) => {
    if (!row.ultimoCertificado) return;
    setActiveRowId(row.id);
    showSupportSuccessToast(
      toastRef,
      'Certificado verificado',
      `Descargando ${row.ultimoCertificado.archivoNombre} (${row.ultimoCertificado.numeroCertificado}).`
    );
  };

  if (session.rol === 'RESPONSABLE_FACULTAD') {
    return (
      <PageShell>
        <Toast ref={toastRef} />
        <SupportPageHeader
          crumbs={[{ label: 'Soporte Técnico' }, { label: 'Metrología' }]}
          title="Metrología y Calibración ISO/IEC 17025"
          subtitle="Control de vigencia metrológica y certificados de calibración."
          trace={`Sesión activa: ${session.nombre}`}
        />
        <SupportForbiddenPanel
          rol={session.rol}
          recurso="Metrología e Instrumentación"
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <Toast ref={toastRef} />

      {/* CMP-001: PageHeader */}
      <SupportPageHeader
        crumbs={[{ label: 'Soporte Técnico' }, { label: 'Metrología' }]}
        title="Metrología y Calibración ISO/IEC 17025"
        subtitle="Control de vigencia metrológica, incertidumbre expandida y certificados de calibración."
        trace={`Sesión activa: ${session.nombre}`}
      />

      {/* CMP-002: 3 SupportKpiCard clickables */}
      {loading ? (
        <SupportKpiSkeleton count={3} />
      ) : (
        <section
          aria-label="Indicadores de vigencia metrológica"
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <SupportKpiCard
            label="Vigentes"
            value={formatNumPE(kpiCounts.vigentes)}
            hint="Calibración al día"
            tone="success"
            active={vigencia === 'VIGENTE'}
            onClick={() => toggleVigenciaKpi('VIGENTE')}
            icon={<CheckCircle2 className="h-5 w-5" />}
          />
          <SupportKpiCard
            label="Próximos a vencer"
            value={formatNumPE(kpiCounts.porVencer)}
            hint="Programar recalibración"
            tone="warning"
            active={vigencia === 'POR_VENCER'}
            onClick={() => toggleVigenciaKpi('POR_VENCER')}
            icon={<AlertTriangle className="h-5 w-5" />}
          />
          <SupportKpiCard
            label="Vencidos"
            value={formatNumPE(kpiCounts.vencidos)}
            hint="Bloqueo de ensayos críticos"
            tone="danger"
            active={vigencia === 'VENCIDO'}
            onClick={() => toggleVigenciaKpi('VENCIDO')}
            icon={<AlertOctagon className="h-5 w-5" />}
          />
        </section>
      )}

      {/* CMP-003: FilterToolbar */}
      <section
        aria-label="Filtros de instrumentos de metrología"
        className="flex flex-col gap-3 rounded-brand border border-gray-200 bg-card p-4 shadow-card lg:flex-row lg:items-end"
      >
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="flt-met-q" className="text-xs font-semibold text-gray-700">
              Buscar instrumento
            </label>
            <span className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400"
                aria-hidden="true"
              />
              <InputText
                id="flt-met-q"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Código patrimonial, equipo o marca…"
                className="w-full pl-9"
              />
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="flt-met-lab" className="text-xs font-semibold text-gray-700">
              Laboratorio
            </label>
            <Dropdown
              inputId="flt-met-lab"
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
            <label htmlFor="flt-met-vigencia" className="text-xs font-semibold text-gray-700">
              Vigencia
            </label>
            <Dropdown
              inputId="flt-met-vigencia"
              value={vigencia}
              options={VIGENCIA_OPTIONS}
              onChange={(e) => setVigencia((e.value as VigenciaMetrologica | null) ?? null)}
              placeholder="Todas las vigencias"
              showClear
              className="w-full"
            />
          </div>
        </div>

        <div className="flex items-center justify-end">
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

      {/* CMP-004 / Estados */}
      {loading ? (
        <SupportTableSkeleton rows={5} columns={7} label="Cargando instrumentos metrológicos" />
      ) : error ? (
        <SupportErrorPanel error={error} onRetry={() => void fetchData()} />
      ) : instrumentos.length === 0 ? (
        hasFilters ? (
          <SupportEmptyPanel
            variant="no-results"
            title="No hay instrumentos que coincidan con la búsqueda"
            description="Prueba limpiando el término de búsqueda o cambiando los filtros de laboratorio y vigencia."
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
            title="Sin instrumentos metrológicos registrados"
            description="Los instrumentos sujetos a calibración ISO/IEC 17025 aparecerán aquí para su seguimiento."
          />
        )
      ) : (
        <section
          aria-label="Tabla de instrumentos de metrología"
          className="flex h-[calc(100vh-26rem)] min-h-[360px] flex-col rounded-brand border border-gray-200 bg-card shadow-card overflow-hidden"
        >
          <DataTable
            value={instrumentos}
            dataKey="id"
            scrollable
            scrollHeight="flex"
            paginator
            rows={10}
            rowsPerPageOptions={[10, 20, 50]}
            rowClassName={rowClassName}
            emptyMessage="Sin instrumentos."
            className="flex-1 text-sm"
          >
            <Column
              field="denominacion"
              header="Instrumento"
              sortable
              style={{ minWidth: '16rem' }}
              body={(row: InstrumentoMetrologiaDTO) => (
                <div className="min-w-0">
                  <p className="truncate font-semibold text-gray-900 max-w-[260px]" title={row.denominacion}>
                    {row.denominacion}
                  </p>
                  <p className="text-xs text-gray-500 tabular-nums">
                    {row.codigoPatrimonial} · {row.marcaModelo}
                  </p>
                </div>
              )}
            />
            <Column
              field="laboratorioCodigo"
              header="Laboratorio"
              sortable
              style={{ minWidth: '9rem' }}
              body={(row: InstrumentoMetrologiaDTO) => (
                <div>
                  <p className="font-medium text-gray-800">{row.laboratorioCodigo}</p>
                  <p className="truncate text-xs text-gray-500 max-w-[160px]" title={row.laboratorioNombre}>
                    {row.laboratorioNombre}
                  </p>
                </div>
              )}
            />
            <Column
              field="ultimaCalibracion"
              header="Última calib."
              sortable
              style={{ minWidth: '8rem' }}
              body={(row: InstrumentoMetrologiaDTO) => (
                <span className="tabular-nums text-gray-800">
                  {formatDatePE(row.ultimaCalibracion)}
                </span>
              )}
            />
            <Column
              field="proximaCalibracion"
              header="Próxima calib."
              sortable
              style={{ minWidth: '8rem' }}
              body={(row: InstrumentoMetrologiaDTO) => (
                <span className="tabular-nums font-medium text-gray-900">
                  {formatDatePE(row.proximaCalibracion)}
                </span>
              )}
            />
            <Column
              field="incertidumbreExpandida"
              header="Incertidumbre"
              style={{ minWidth: '10rem' }}
              body={(row: InstrumentoMetrologiaDTO) => (
                <span className="text-xs text-gray-700 tabular-nums">
                  {row.incertidumbreExpandida}
                </span>
              )}
            />
            <Column
              field="vigencia"
              header="Vigencia"
              sortable
              style={{ minWidth: '9rem' }}
              body={(row: InstrumentoMetrologiaDTO) => (
                <MetrologyVigenciaTag vigencia={row.vigencia} />
              )}
            />
            <Column
              header="Certificado"
              style={{ minWidth: '12rem' }}
              body={(row: InstrumentoMetrologiaDTO) =>
                row.ultimoCertificado ? (
                  <Button
                    type="button"
                    link
                    size="small"
                    icon={<FileDown className="mr-1.5 h-4 w-4 shrink-0" aria-hidden="true" />}
                    label={row.ultimoCertificado.numeroCertificado}
                    onClick={() => handleDownloadCert(row)}
                    className="p-0 text-left text-xs font-semibold text-link hover:text-link-hover"
                    aria-label={`Descargar certificado ${row.ultimoCertificado.numeroCertificado}`}
                  />
                ) : (
                  <span className="text-xs text-gray-400">Sin certificado</span>
                )
              }
            />
            <Column
              header="Acciones"
              style={{ minWidth: '13.5rem' }}
              body={(row: InstrumentoMetrologiaDTO) => (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    label="Calibrar"
                    icon={<Gauge className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />}
                    size="small"
                    outlined
                    onClick={() => handleOpenCalibrar(row)}
                    className="min-h-[36px]"
                  />
                  <Button
                    type="button"
                    label="Certificado"
                    icon={<FilePlus2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />}
                    size="small"
                    severity="secondary"
                    outlined
                    onClick={() => handleOpenCertificado(row)}
                    className="min-h-[36px]"
                  />
                </div>
              )}
            />
          </DataTable>
        </section>
      )}

      {/* Diálogos */}
      <RegistrarCalibracionDialog
        visible={Boolean(calibrarTarget)}
        instrumento={calibrarTarget}
        rol={session.rol}
        onHide={() => setCalibrarTarget(null)}
        onSaved={(updated) => {
          setInstrumentos((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
          setAllInstrumentos((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        }}
        toast={toastRef}
      />

      <CertificadoMetrologicoDialog
        visible={Boolean(certificadoTarget)}
        instrumento={certificadoTarget}
        rol={session.rol}
        onHide={() => setCertificadoTarget(null)}
        onSaved={(updated) => {
          setInstrumentos((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
          setAllInstrumentos((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        }}
        toast={toastRef}
      />
    </PageShell>
  );
}
