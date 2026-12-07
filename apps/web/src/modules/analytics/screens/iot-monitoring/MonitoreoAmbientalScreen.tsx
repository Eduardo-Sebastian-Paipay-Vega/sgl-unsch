'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import { Tooltip } from 'primereact/tooltip';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';
import { PageShell } from '@/shared/components/layout/PageShell';
import type { SystemErrorCode } from '@/shared/system-states/types';
import {
  iotMapAdapter,
  isIotMapAdapterError,
  type EnvironmentalTelemetryDTO,
  type MonitoredLabDTO
} from '@/modules/analytics/adapters/iot-map.adapter';
import { obtenerSesionAnalytics } from '@/modules/analytics/adapters/analytics.adapter';
import { TelemetryHeaderBar } from './TelemetryHeaderBar';
import { EnvironmentalGaugesGrid } from './EnvironmentalGaugesGrid';
import { SensorFloorMapAndTable } from './SensorFloorMapAndTable';
import { TelemetryTimeSeriesPanel } from './TelemetryTimeSeriesPanel';
import { EnvironmentalAlertsTable } from './EnvironmentalAlertsTable';
import {
  CriticalThresholdBanner,
  TelemetryKnobsSkeleton,
  TelemetryNoSensorsEmpty
} from './TelemetryFeedback';

const POLLING_INTERVAL_MS = 30_000;

export function MonitoreoAmbientalScreen() {
  const toastRef = useRef<Toast | null>(null);
  const tickRef = useRef<number>(0);
  const lastCriticalNotifiedRef = useRef<string | null>(null);

  const [labs, setLabs] = useState<MonitoredLabDTO[]>([]);
  const [selectedLabId, setSelectedLabId] = useState<string>('');
  const [labError, setLabError] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<EnvironmentalTelemetryDTO | null>(null);
  const [initialLoading, setInitialLoading] = useState<boolean>(true);
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<{
    code: SystemErrorCode;
    message: string;
    traceId?: string;
  } | null>(null);

  const fetchReadings = useCallback(
    async (labId: string, isInitial = false) => {
      if (!labId) {
        setLabError('Debe seleccionar una sala monitoreada.');
        return;
      }
      setLabError(null);
      if (isInitial) {
        setInitialLoading(true);
      } else {
        setIsFetching(true);
      }
      setErrorState(null);

      try {
        const currentTick = tickRef.current;
        tickRef.current += 1;
        const data = await iotMapAdapter.getEnvironmentalReadings(labId, { tick: currentTick });
        setTelemetry(data);

        if (data) {
          const isTempCrit =
            data.lecturas.temperaturaEstado === 'CRITICO' ||
            (data.esSalaServidores && data.lecturas.temperaturaC > 24);
          const isSmokeCrit = data.lecturas.humoEstado === 'CRITICO';
          if (isTempCrit || isSmokeCrit) {
            const alertKey = `${data.laboratorioId}-${data.lecturas.temperaturaC}-${data.lecturas.humoPpm}`;
            if (lastCriticalNotifiedRef.current !== alertKey) {
              lastCriticalNotifiedRef.current = alertKey;
              toastRef.current?.show({
                severity: 'error',
                summary: 'Alerta Crítica IoT',
                detail: isTempCrit
                  ? `${data.nombreLab}: temperatura en ${data.lecturas.temperaturaC} °C supera el umbral (${data.lecturas.temperaturaUmbralMax} °C).`
                  : `${data.nombreLab}: nivel de humo crítico (${data.lecturas.humoPpm} ppm).`,
                sticky: true
              });
            }
          }
        }
      } catch (err) {
        if (isIotMapAdapterError(err)) {
          const code: SystemErrorCode =
            err.status === 403 || err.status === 404 || err.status === 500 || err.status === 502
              ? err.status
              : 502;
          setErrorState({ code, message: err.message, traceId: err.traceId });
          toastRef.current?.show({
            severity: 'error',
            summary: 'Fallo de comunicación con gateway IoT',
            detail: `${err.message} (Ref: ${err.traceId})`,
            sticky: true
          });
        } else {
          setErrorState({
            code: 500,
            message: 'No se pudo obtener la telemetría ambiental.'
          });
        }
      } finally {
        setInitialLoading(false);
        setIsFetching(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        const sesion = obtenerSesionAnalytics('ADMIN');
        const monitored = await iotMapAdapter.getMonitoredLabs(sesion.rol);
        if (!active) return;
        setLabs(monitored);
        const firstId = monitored[0]?.id ?? '';
        setSelectedLabId(firstId);
        if (firstId) {
          await fetchReadings(firstId, true);
        } else {
          setInitialLoading(false);
        }
      } catch {
        if (!active) return;
        setErrorState({
          code: 502,
          message: 'No se pudo cargar el catálogo de salas monitoreadas.'
        });
        setInitialLoading(false);
      }
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, [fetchReadings]);

  useEffect(() => {
    if (!selectedLabId) return;
    const timer = window.setInterval(() => {
      void fetchReadings(selectedLabId, false);
    }, POLLING_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [selectedLabId, fetchReadings]);

  const handleSelectLab = (nextLabId: string) => {
    setSelectedLabId(nextLabId);
    lastCriticalNotifiedRef.current = null;
    if (!nextLabId) {
      setLabError('Debe seleccionar una sala monitoreada.');
      return;
    }
    setLabError(null);
    void fetchReadings(nextLabId, true);
  };

  if (initialLoading) {
    return (
      <PageShell>
        <div aria-live="assertive" className="sr-only">
          <Toast ref={toastRef} />
        </div>
        <TelemetryHeaderBar
          labs={labs}
          selectedLabId={selectedLabId}
          onSelectLab={handleSelectLab}
          actualizadoEn={telemetry?.actualizadoEn ?? null}
          isFetching={isFetching}
          onRefreshNow={() => void fetchReadings(selectedLabId, false)}
          labError={labError}
        />
        <TelemetryKnobsSkeleton />
      </PageShell>
    );
  }

  if (errorState) {
    return (
      <PageShell>
        <div aria-live="assertive" className="sr-only">
          <Toast ref={toastRef} />
        </div>
        <TelemetryHeaderBar
          labs={labs}
          selectedLabId={selectedLabId}
          onSelectLab={handleSelectLab}
          actualizadoEn={telemetry?.actualizadoEn ?? null}
          isFetching={isFetching}
          onRefreshNow={() => void fetchReadings(selectedLabId, false)}
          labError={labError}
        />
        <ErrorScreen
          code={errorState.code}
          description={errorState.message}
          traceId={errorState.traceId}
          onRetry={() => void fetchReadings(selectedLabId, true)}
        />
      </PageShell>
    );
  }

  const selectedLabMeta = labs.find((l) => l.id === selectedLabId);
  const hasCriticalTemp =
    telemetry !== null &&
    (telemetry.lecturas.temperaturaEstado === 'CRITICO' ||
      (telemetry.esSalaServidores && telemetry.lecturas.temperaturaC > 24));

  return (
    <PageShell>
      <div aria-live="assertive" className="sr-only">
        <Toast ref={toastRef} />
      </div>
      <Tooltip target=".iot-alert-tooltip" position="top" />

      <TelemetryHeaderBar
        labs={labs}
        selectedLabId={selectedLabId}
        onSelectLab={handleSelectLab}
        actualizadoEn={telemetry?.actualizadoEn ?? null}
        isFetching={isFetching}
        onRefreshNow={() => void fetchReadings(selectedLabId, false)}
        labError={labError}
      />

      {!telemetry ? (
        <TelemetryNoSensorsEmpty labName={selectedLabMeta?.nombreLab} />
      ) : (
        <>
          {hasCriticalTemp && (
            <CriticalThresholdBanner
              temperaturaC={telemetry.lecturas.temperaturaC}
              umbralMax={telemetry.lecturas.temperaturaUmbralMax}
              esSalaServidores={telemetry.esSalaServidores}
            />
          )}

          <EnvironmentalGaugesGrid
            lecturas={telemetry.lecturas}
            esSalaServidores={telemetry.esSalaServidores}
          />

          <SensorFloorMapAndTable
            sensores={telemetry.sensores2D}
            nombreLab={telemetry.nombreLab}
          />

          <TelemetryTimeSeriesPanel
            serie24h={telemetry.serie24h}
            temperaturaUmbralMax={telemetry.lecturas.temperaturaUmbralMax}
          />

          <EnvironmentalAlertsTable alertas={telemetry.alertas} />
        </>
      )}
    </PageShell>
  );
}
