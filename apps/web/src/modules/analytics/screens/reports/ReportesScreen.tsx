'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import {
  analyticsAdapter,
  isAnalyticsAdapterError,
  obtenerSesionAnalytics
} from '@/modules/analytics/adapters/analytics.adapter';
import type {
  ReportExportFormat,
  ReportPreviewResultDTO,
  ReportTemplateDTO,
  ReportTemplateType,
  ScopeOptionDTO
} from '@/modules/analytics/adapters/analytics.adapter';
import type { SystemErrorCode } from '@/shared/system-states/types';
import { PageShell } from '@/shared/components/layout/PageShell';
import { TemplateCatalogHeader } from './TemplateCatalogHeader';
import { ReportFilterBuilder } from './ReportFilterBuilder';
import type { ReportFilterValues } from './ReportFilterBuilder';
import { ReportPreviewTable } from './ReportPreviewTable';
import { ExportSplitButtonBar } from './ExportSplitButtonBar';
import { ReportsFeedback } from './ReportsFeedback';

function getDefaultDateRange(): [Date, Date] {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 30);
  return [start, end];
}

function mapAdapterStatusToErrorCode(status: number): SystemErrorCode {
  if (status === 400 || status === 422) return 400;
  if (status === 401) return 401;
  if (status === 403) return 403;
  if (status === 404) return 404;
  if (status === 429) return 429;
  if (status === 502) return 502;
  if (status === 503) return 503;
  if (status === 504) return 504;
  return 500;
}

export function ReportesScreen() {
  const toastRef = useRef<Toast>(null);
  const sesion = obtenerSesionAnalytics();

  const [templates, setTemplates] = useState<ReportTemplateDTO[]>([]);
  const [scopes, setScopes] = useState<ScopeOptionDTO[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplateType | null>('INVENTARIO');
  const [filters, setFilters] = useState<ReportFilterValues>({
    dateRange: getDefaultDateRange(),
    ambitoId: 'all',
    categorias: [],
    estados: []
  });

  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [hasAttemptedPreview, setHasAttemptedPreview] = useState<boolean>(false);
  const [preview, setPreview] = useState<ReportPreviewResultDTO | null>(null);
  const [errorState, setErrorState] = useState<{
    code: SystemErrorCode;
    message: string;
    traceId?: string;
    isLimit100k?: boolean;
  } | null>(null);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);

  useEffect(() => {
    let active = true;
    const loadCatalogs = async () => {
      try {
        const [tplList, scopeList] = await Promise.all([
          analyticsAdapter.getReportTemplates(),
          analyticsAdapter.getScopeCatalog(sesion.rol)
        ]);
        if (!active) return;
        setTemplates(tplList);
        setScopes(scopeList);
        if (scopeList.length > 0 && !scopeList.some((s) => s.id === 'all')) {
          setFilters((prev) => ({ ...prev, ambitoId: scopeList[0].id }));
        }
      } catch (err) {
        if (!active) return;
        const msg = isAnalyticsAdapterError(err)
          ? err.message
          : 'No se pudo cargar el catálogo de plantillas de reporte.';
        toastRef.current?.show({
          severity: 'error',
          summary: 'Error de carga',
          detail: msg,
          sticky: true
        });
      } finally {
        if (active) setIsInitialLoading(false);
      }
    };
    void loadCatalogs();
    return () => {
      active = false;
    };
  }, [sesion.rol]);

  const runPreview = useCallback(async () => {
    if (!selectedTemplate || !filters.dateRange?.[0] || !filters.dateRange?.[1]) return;
    setIsPreviewLoading(true);
    setHasAttemptedPreview(true);
    setErrorState(null);

    try {
      const result = await analyticsAdapter.previewReport({
        tipoReporte: selectedTemplate,
        fechaInicio: filters.dateRange[0].toISOString().slice(0, 10),
        fechaFin: filters.dateRange[1].toISOString().slice(0, 10),
        ambitoId: filters.ambitoId,
        categorias: filters.categorias,
        estados: filters.estados
      });
      setPreview(result);
    } catch (err) {
      setPreview(null);
      if (isAnalyticsAdapterError(err)) {
        const isLimit100k = err.code === 'REPORT_LIMIT_EXCEEDED';
        setErrorState({
          code: mapAdapterStatusToErrorCode(err.status),
          message: err.message,
          traceId: err.traceId,
          isLimit100k
        });
        toastRef.current?.show({
          severity: 'error',
          summary: isLimit100k ? 'Límite de volumen excedido' : 'Error al previsualizar',
          detail: `${err.message} (Ref: ${err.traceId})`,
          sticky: true
        });
      } else {
        setErrorState({
          code: 500,
          message: 'Error inesperado al generar la vista previa del reporte.'
        });
        toastRef.current?.show({
          severity: 'error',
          summary: 'Error inesperado',
          detail: 'No se pudo generar la vista previa del reporte.',
          sticky: true
        });
      }
    } finally {
      setIsPreviewLoading(false);
    }
  }, [selectedTemplate, filters]);

  const handleSelectTemplate = (tipo: ReportTemplateType) => {
    setSelectedTemplate(tipo);
    setFilters((prev) => ({ ...prev, categorias: [], estados: [] }));
    setErrorState(null);
  };

  const handleResetFilters = () => {
    const defaultScope = scopes.some((s) => s.id === 'all') ? 'all' : (scopes[0]?.id ?? 'all');
    setFilters({
      dateRange: getDefaultDateRange(),
      ambitoId: defaultScope,
      categorias: [],
      estados: []
    });
    setHasAttemptedPreview(false);
    setPreview(null);
    setErrorState(null);
  };

  const handleExport = async (formato: ReportExportFormat) => {
    if (!selectedTemplate || !preview || preview.previewRows.length === 0) return;
    setIsExporting(true);
    setExportProgress(10);

    try {
      const exported = await analyticsAdapter.exportReport({
        tipoReporte: selectedTemplate,
        formato,
        rows: preview.previewRows,
        onProgress: (pct) => setExportProgress(pct)
      });

      const url = URL.createObjectURL(exported.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = exported.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      toastRef.current?.show({
        severity: 'success',
        summary: 'Archivo generado',
        detail: `Descarga iniciada: ${exported.fileName}`,
        life: 4000
      });
    } catch (err) {
      const detail = isAnalyticsAdapterError(err)
        ? `${err.message} (Ref: ${err.traceId})`
        : 'No se pudo compilar el archivo de exportación.';
      toastRef.current?.show({
        severity: 'error',
        summary: 'Error de exportación',
        detail,
        sticky: true
      });
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  const isEmptyResults = Boolean(
    hasAttemptedPreview && !isPreviewLoading && !errorState && preview && preview.previewRows.length === 0
  );
  const canExport = Boolean(
    !isPreviewLoading && !errorState && preview && preview.previewRows.length > 0
  );

  return (
    <PageShell>
      <Toast ref={toastRef} position="top-right" />

      <TemplateCatalogHeader
        templates={templates}
        selectedTemplate={selectedTemplate}
        onSelectTemplate={handleSelectTemplate}
        disabled={isInitialLoading || isPreviewLoading || isExporting}
        ambitoLabel={sesion.ambitoLabel}
      />

      <ReportFilterBuilder
        tipoReporte={selectedTemplate}
        scopes={scopes}
        values={filters}
        isPreviewLoading={isPreviewLoading}
        onChange={setFilters}
        onPreview={runPreview}
        onReset={handleResetFilters}
      />

      <ExportSplitButtonBar
        tipoReporte={selectedTemplate}
        canExport={canExport}
        isExporting={isExporting}
        exportProgress={exportProgress}
        onExport={handleExport}
      />

      <ReportsFeedback
        isLoading={isInitialLoading || isPreviewLoading}
        hasAttemptedPreview={hasAttemptedPreview}
        isEmptyResults={isEmptyResults}
        isOverflowTruncated={Boolean(preview?.isTruncatedTo50 && !isEmptyResults)}
        totalCount={preview?.totalCount ?? 0}
        errorState={errorState}
        onResetFilters={handleResetFilters}
        onRetry={runPreview}
      />

      {!isInitialLoading && !isPreviewLoading && !errorState && preview && preview.previewRows.length > 0 && (
        <ReportPreviewTable preview={preview} />
      )}
    </PageShell>
  );
}
