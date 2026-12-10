'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Toast } from 'primereact/toast';
import {
  academicAdapter,
  type OpenLabAvailabilityDTO,
  type OpenLabTurnDTO,
  type SimulationMode
} from '../../adapters/academic.adapter';
import { showAcademicErrorToast } from '../../components/AcademicCommon';
import { PageShell } from '@/shared/components/layout/PageShell';
import { OpenLabHeaderBanner } from './OpenLabHeaderBanner';
import { OpenLabCardsGrid } from './OpenLabCardsGrid';
import { ReserveTurnDialog } from './ReserveTurnDialog';
import {
  OpenLabEmptyState,
  OpenLabErrorState,
  OpenLabLoadingSkeleton
} from './OpenLabFeedback';

export function OpenLabScreen() {
  const searchParams = useSearchParams();
  const sim = (searchParams.get('simular') as SimulationMode) ?? null;
  const toastRef = useRef<Toast>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [labs, setLabs] = useState<OpenLabAvailabilityDTO[]>([]);
  const [activeTurn, setActiveTurn] = useState<OpenLabTurnDTO | null>(null);
  const [selectedLab, setSelectedLab] = useState<OpenLabAvailabilityDTO | null>(
    null
  );

  const loadAvailability = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await academicAdapter.getOpenLabAvailability(sim);
      setLabs(res.labs);
      setActiveTurn(res.activeTurn);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [sim]);

  useEffect(() => {
    void loadAvailability();
  }, [loadAvailability]);

  const handleReserveTurn = async (payload: {
    laboratorioId: string;
    codigoEstudiante: string;
    nombreEstudiante: string;
    fechaInicio: string;
    duracionHoras: 1 | 2;
  }) => {
    setActionLoading(true);
    try {
      const res = await academicAdapter.reserveOpenLabTurn(payload);
      setActiveTurn(res.turn);
      setLabs((prev) =>
        prev.map((l) =>
          l.laboratorio_id === res.updatedLab.laboratorio_id
            ? res.updatedLab
            : l
        )
      );
      toastRef.current?.show({
        severity: 'success',
        summary: 'Turno Open Lab confirmado',
        detail: `Puesto ${res.turn.puesto_asignado} asignado por ${res.turn.duracion_horas}h.`,
        life: 3500
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'No se pudo reservar el turno');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <PageShell>
      <Toast ref={toastRef} />

      {loading ? (
        <OpenLabLoadingSkeleton />
      ) : error ? (
        <OpenLabErrorState
          error={error}
          onRetry={() => void loadAvailability()}
        />
      ) : (
        <>
          <OpenLabHeaderBanner activeTurn={activeTurn} />

          {labs.length === 0 ? (
            <OpenLabEmptyState onRetry={() => void loadAvailability()} />
          ) : (
            <OpenLabCardsGrid
              labs={labs}
              onReserveClick={(lab) => setSelectedLab(lab)}
            />
          )}
        </>
      )}

      <ReserveTurnDialog
        lab={selectedLab}
        loading={actionLoading}
        onHide={() => setSelectedLab(null)}
        onSubmit={handleReserveTurn}
      />
    </PageShell>
  );
}
