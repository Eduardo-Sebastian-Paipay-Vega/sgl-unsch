'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Toast } from 'primereact/toast';
import {
  academicAdapter,
  type HighEndEquipmentDTO,
  type ResearchRunDTO,
  type SimulationMode
} from '../../adapters/academic.adapter';
import { useDebounce } from '../../lib/hooks';
import { showAcademicErrorToast } from '../../components/AcademicCommon';
import { PageShell } from '@/shared/components/layout/PageShell';
import { BitacoraHeader } from './BitacoraHeader';
import { EquipmentFilterBar } from './EquipmentFilterBar';
import { ResearchLogDataTable } from './ResearchLogDataTable';
import { ExperimentRunDialog } from './ExperimentRunDialog';
import {
  BitacoraEmptyState,
  BitacoraErrorState,
  BitacoraLoadingSkeleton
} from './BitacoraFeedback';

export function BitacoraInvestigacionScreen() {
  const searchParams = useSearchParams();
  const sim = (searchParams.get('simular') as SimulationMode) ?? null;
  const toastRef = useRef<Toast>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [equipments, setEquipments] = useState<HighEndEquipmentDTO[]>([]);
  const [runs, setRuns] = useState<ResearchRunDTO[]>([]);

  const [selectedEquipmentId, setSelectedEquipmentId] = useState('ALL');
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText, 300);

  const [dialogOpen, setDialogOpen] = useState(false);

  const loadLog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await academicAdapter.getResearchLog(sim);
      setEquipments(res.equipments);
      setRuns(res.runs);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [sim]);

  useEffect(() => {
    void loadLog();
  }, [loadLog]);

  const filteredRuns = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return runs.filter((r) => {
      if (
        selectedEquipmentId !== 'ALL' &&
        r.activo_id !== selectedEquipmentId
      ) {
        return false;
      }
      if (
        q &&
        !r.codigo_proyecto_vri.toLowerCase().includes(q) &&
        !r.investigador_principal.toLowerCase().includes(q) &&
        !r.activo_nombre.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [runs, selectedEquipmentId, debouncedSearch]);

  const totalHoursFiltered = useMemo(
    () => filteredRuns.reduce((sum, r) => sum + r.horas_uso, 0),
    [filteredRuns]
  );

  const hasFilters =
    selectedEquipmentId !== 'ALL' || Boolean(debouncedSearch.trim());

  const handleRegisterRun = async (payload: {
    activoId: string;
    codigoProyectoVri: string;
    investigadorPrincipal: string;
    fechaCorrida: string;
    horasUso: number;
    temperaturaC: number;
    humedadRelativa: number;
    calibracionVerificada: boolean;
    observaciones: string;
  }) => {
    setActionLoading(true);
    try {
      const res = await academicAdapter.registerResearchRun(payload);
      setRuns((prev) => [res.run, ...prev]);
      setEquipments((prev) =>
        prev.map((e) =>
          e.id === res.updatedEquipment.id ? res.updatedEquipment : e
        )
      );
      toastRef.current?.show({
        severity: 'success',
        summary: 'Corrida experimental registrada',
        detail: `Se acumularon ${res.run.horas_uso.toFixed(1)}h al equipo ${res.run.activo_codigo}.`,
        life: 3500
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'No se pudo registrar la corrida');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <PageShell>
      <Toast ref={toastRef} />

      {loading ? (
        <BitacoraLoadingSkeleton />
      ) : error ? (
        <BitacoraErrorState error={error} onRetry={() => void loadLog()} />
      ) : (
        <>
          <BitacoraHeader
            loading={actionLoading}
            onNewRun={() => setDialogOpen(true)}
          />

          <EquipmentFilterBar
            equipments={equipments}
            selectedEquipmentId={selectedEquipmentId}
            onSelectEquipment={setSelectedEquipmentId}
            searchQuery={searchText}
            onSearchChange={setSearchText}
            totalRunsCount={filteredRuns.length}
            totalHoursFiltered={totalHoursFiltered}
          />

          {runs.length === 0 ? (
            <BitacoraEmptyState
              variant="first-use"
              onAction={() => setDialogOpen(true)}
            />
          ) : filteredRuns.length === 0 && hasFilters ? (
            <BitacoraEmptyState
              variant="no-results"
              onAction={() => {
                setSelectedEquipmentId('ALL');
                setSearchText('');
              }}
            />
          ) : (
            <ResearchLogDataTable runs={filteredRuns} />
          )}
        </>
      )}

      <ExperimentRunDialog
        visible={dialogOpen}
        equipments={equipments}
        loading={actionLoading}
        onHide={() => setDialogOpen(false)}
        onSubmit={handleRegisterRun}
      />
    </PageShell>
  );
}
