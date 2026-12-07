'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import { Button } from 'primereact/button';
import { RefreshCw } from 'lucide-react';
import {
  analyticsAdapter,
  isAnalyticsAdapterError,
  obtenerSesionAnalytics
} from '@/modules/analytics/adapters/analytics.adapter';
import type {
  AccreditationSchoolDTO,
  AccreditationStandard,
  AccreditationStatusDTO,
  CanonicalRole
} from '@/modules/analytics/adapters/analytics.adapter';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';
import type { SystemErrorCode } from '@/shared/system-states/types';
import {
  AccreditationScopeBar,
  validateAcademicPeriod
} from './AccreditationScopeBar';
import { ComplianceSummaryCard } from './ComplianceSummaryCard';
import { CriteriaAccordion } from './CriteriaAccordion';
import {
  AccreditationCompileProgress,
  AccreditationInitialEmpty,
  AccreditationLoadingSkeleton
} from './AccreditationFeedback';

interface AccreditationErrorState {
  code: SystemErrorCode;
  message: string;
  traceId: string;
}

export function AcreditacionScreen() {
  const toastRef = useRef<Toast>(null);

  const [role, setRole] = useState<CanonicalRole>('ADMIN');
  const [userName, setUserName] = useState<string>('Administrador OTIC');
  const [schools, setSchools] = useState<AccreditationSchoolDTO[]>([]);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  const [period, setPeriod] = useState<string>('2026-II');
  const [periodError, setPeriodError] = useState<string | null>(null);
  const [standard, setStandard] = useState<AccreditationStandard>('AMBOS');

  const [status, setStatus] = useState<AccreditationStatusDTO | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [compileProgress, setCompileProgress] = useState<number>(0);
  const [errorState, setErrorState] = useState<AccreditationErrorState | null>(null);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const session = obtenerSesionAnalytics('ADMIN');
      if (!active) return;
      setRole(session.rol);
      setUserName(session.nombre);

      try {
        const list = await analyticsAdapter.getAccreditationSchools(session.rol);
        if (active) {
          setSchools(list);
        }
      } catch {
        // El listado de escuelas se mantiene vacío si falla la carga inicial
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const loadAccreditationStatus = useCallback(
    async (schoolId: string, periodo: string, estandar: AccreditationStandard) => {
      if (validateAcademicPeriod(periodo) !== null) {
        return;
      }
      setIsLoading(true);
      setErrorState(null);

      try {
        const res = await analyticsAdapter.getAccreditationStatus({
          escuelaId: schoolId,
          periodoAcademico: periodo.trim().toUpperCase(),
          estandar
        });
        setStatus(res);
      } catch (err: unknown) {
        const mappedCode: SystemErrorCode = isAnalyticsAdapterError(err)
          ? err.status === 403
            ? 403
            : err.status === 0
              ? 502
              : 500
          : 500;
        const message = isAnalyticsAdapterError(err)
          ? err.message
          : 'No se pudo evaluar el dossier de acreditación.';
        const traceId = isAnalyticsAdapterError(err) ? err.traceId : 'trc-anl-unknown';

        setErrorState({ code: mappedCode, message, traceId });

        toastRef.current?.show({
          severity: 'error',
          summary: 'Error al evaluar acreditación',
          detail: (
            <div className="space-y-2">
              <p className="text-sm">{message}</p>
              <p className="text-xs font-mono tabular-nums">Trace ID: {traceId}</p>
              <Button
                type="button"
                size="small"
                label="Reintentar"
                icon={<RefreshCw className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />}
                onClick={() => {
                  toastRef.current?.clear();
                  void loadAccreditationStatus(schoolId, periodo, estandar);
                }}
                className="min-h-[36px]"
              />
            </div>
          ),
          sticky: true
        });
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const handleSchoolChange = (schoolId: string) => {
    setSelectedSchoolId(schoolId);
    void loadAccreditationStatus(schoolId, period, standard);
  };

  const handlePeriodChange = (nextPeriod: string) => {
    setPeriod(nextPeriod);
    if (selectedSchoolId && validateAcademicPeriod(nextPeriod) === null) {
      void loadAccreditationStatus(selectedSchoolId, nextPeriod, standard);
    }
  };

  const handleStandardChange = (nextStandard: AccreditationStandard) => {
    setStandard(nextStandard);
    if (selectedSchoolId) {
      void loadAccreditationStatus(selectedSchoolId, period, nextStandard);
    }
  };

  const handleCompileDossier = async () => {
    if (!selectedSchoolId || !status) return;
    const validationErr = validateAcademicPeriod(period);
    if (validationErr) {
      setPeriodError(validationErr);
      return;
    }

    setIsCompiling(true);
    setCompileProgress(0);

    try {
      const compiled = await analyticsAdapter.compileDossier({
        escuelaId: selectedSchoolId,
        periodoAcademico: period.trim().toUpperCase(),
        estandar: standard,
        porcentajeCumplimiento: status.cumplimientoGlobalPct,
        actorEmail: 'otic.calidad@unsch.edu.pe',
        onProgress: (pct) => setCompileProgress(pct)
      });

      setStatus((prev) =>
        prev
          ? {
              ...prev,
              dossiersCompilados: [compiled, ...prev.dossiersCompilados]
            }
          : prev
      );

      toastRef.current?.show({
        severity: 'success',
        summary: 'Dossier compilado con éxito',
        detail: `Hash SHA-256: ${compiled.hashIntegridad.slice(0, 20)}…`,
        life: 6000
      });
    } catch (err: unknown) {
      const message = isAnalyticsAdapterError(err)
        ? err.message
        : 'Error inesperado al compilar el dossier oficial.';
      const traceId = isAnalyticsAdapterError(err) ? err.traceId : 'trc-anl-compile';

      toastRef.current?.show({
        severity: 'error',
        summary: 'Fallo en compilación de dossier',
        detail: (
          <div className="space-y-2">
            <p className="text-sm">{message}</p>
            <p className="text-xs font-mono tabular-nums">Trace ID: {traceId}</p>
            <Button
              type="button"
              size="small"
              label="Reintentar compilación"
              icon={<RefreshCw className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />}
              onClick={() => {
                toastRef.current?.clear();
                void handleCompileDossier();
              }}
              className="min-h-[36px]"
            />
          </div>
        ),
        sticky: true
      });
    } finally {
      setIsCompiling(false);
    }
  };

  const hasBlockingPending =
    status?.criterios.some((c) => c.estadoCumplimiento === 'PENDIENTE') ?? false;

  return (
    <div className="space-y-6">
      <Toast ref={toastRef} position="top-right" />

      <AccreditationScopeBar
        role={role}
        userName={userName}
        schools={schools}
        selectedSchoolId={selectedSchoolId}
        onSchoolChange={handleSchoolChange}
        period={period}
        onPeriodChange={handlePeriodChange}
        periodError={periodError}
        onPeriodErrorChange={setPeriodError}
        standard={standard}
        onStandardChange={handleStandardChange}
        onCompileDossier={() => void handleCompileDossier()}
        isCompiling={isCompiling}
        hasBlockingPending={hasBlockingPending}
      />

      {isCompiling && <AccreditationCompileProgress progressPct={compileProgress} />}

      {errorState ? (
        <ErrorScreen
          code={errorState.code}
          description={errorState.message}
          traceId={errorState.traceId}
          onRetry={() => {
            if (selectedSchoolId) {
              void loadAccreditationStatus(selectedSchoolId, period, standard);
            }
          }}
        />
      ) : !selectedSchoolId ? (
        <AccreditationInitialEmpty />
      ) : isLoading ? (
        <AccreditationLoadingSkeleton />
      ) : status ? (
        <div className="space-y-6">
          <ComplianceSummaryCard status={status} />
          <CriteriaAccordion criteria={status.criterios} />
        </div>
      ) : null}
    </div>
  );
}
