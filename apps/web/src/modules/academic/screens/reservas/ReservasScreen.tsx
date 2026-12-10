'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Toast } from 'primereact/toast';
import {
  academicAdapter,
  type AcademicLabDTO,
  type ContingencyAlternativeDTO,
  type ReadinessAuditDTO,
  type ReservaExtraordinariaDTO,
  type SimulationMode
} from '../../adapters/academic.adapter';
import { showAcademicErrorToast } from '../../components/AcademicCommon';
import { PageShell } from '@/shared/components/layout/PageShell';
import { ReservasHeader } from './ReservasHeader';
import { CalendarFilterBar } from './CalendarFilterBar';
import { LabScheduleCalendar } from './LabScheduleCalendar';
import { RequestsDataTable } from './RequestsDataTable';
import { ReservationFormDialog } from './ReservationFormDialog';
import { ReadinessAuditDrawer } from './ReadinessAuditDrawer';
import { ContingencyAlternativesDialog } from './ContingencyAlternativesDialog';
import {
  ReservasEmptyState,
  ReservasErrorState,
  ReservasLoadingSkeleton
} from './ReservasFeedback';

export function ReservasScreen() {
  const searchParams = useSearchParams();
  const sim = (searchParams.get('simular') as SimulationMode) ?? null;
  const toastRef = useRef<Toast>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [labs, setLabs] = useState<AcademicLabDTO[]>([]);
  const [reservas, setReservas] = useState<ReservaExtraordinariaDTO[]>([]);

  const [selectedFaculty, setSelectedFaculty] = useState('ALL');
  const [selectedLabId, setSelectedLabId] = useState('ALL');
  const [dateRange, setDateRange] = useState<(Date | null)[] | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [prefilledLabId, setPrefilledLabId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeAudit, setActiveAudit] = useState<ReadinessAuditDTO | null>(null);
  const [contingencyOpen, setContingencyOpen] = useState(false);
  const [alternatives, setAlternatives] = useState<ContingencyAlternativeDTO[]>(
    []
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await academicAdapter.getReservas(sim);
      setLabs(res.labs);
      setReservas(res.reservas);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [sim]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const faculties = useMemo(
    () => Array.from(new Set(labs.map((l) => l.facultad))),
    [labs]
  );

  const filteredReservas = useMemo(() => {
    return reservas.filter((r) => {
      if (selectedFaculty !== 'ALL' && r.facultad !== selectedFaculty) {
        return false;
      }
      if (selectedLabId !== 'ALL' && r.laboratorio_id !== selectedLabId) {
        return false;
      }
      if (dateRange && dateRange[0]) {
        const start = dateRange[0].getTime();
        const end = dateRange[1]
          ? dateRange[1].getTime() + 86_400_000 - 1
          : start + 86_400_000 - 1;
        const rTime = new Date(r.fecha_inicio).getTime();
        if (rTime < start || rTime > end) return false;
      }
      return true;
    });
  }, [reservas, selectedFaculty, selectedLabId, dateRange]);

  const hasFilters =
    selectedFaculty !== 'ALL' || selectedLabId !== 'ALL' || Boolean(dateRange);

  const handleCreateReservation = async (payload: {
    laboratorioId: string;
    solicitanteNombre: string;
    escuela: string;
    motivo: string;
    fechaInicio: string;
    fechaFin: string;
    aforoRequerido: number;
  }) => {
    setActionLoading(true);
    try {
      const created = await academicAdapter.createReserva(payload);
      setReservas((prev) => [created, ...prev]);
      setPrefilledLabId(null);
      toastRef.current?.show({
        severity: 'success',
        summary: 'Reserva registrada',
        detail: `Solicitud para ${created.laboratorio_codigo} enviada a bandeja.`,
        life: 3500
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'No se pudo registrar la reserva');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprove = async (reservaId: string) => {
    setActionLoading(true);
    try {
      const updated = await academicAdapter.updateReservaEstado({
        reservaId,
        estado: 'APROBADA'
      });
      setReservas((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      toastRef.current?.show({
        severity: 'success',
        summary: 'Reserva aprobada',
        detail: `La sala ${updated.laboratorio_codigo} quedó reservada.`,
        life: 3000
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'No se pudo aprobar');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (reservaId: string, motivo: string) => {
    setActionLoading(true);
    try {
      const updated = await academicAdapter.updateReservaEstado({
        reservaId,
        estado: 'RECHAZADA',
        motivoRechazo: motivo
      });
      setReservas((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      toastRef.current?.show({
        severity: 'info',
        summary: 'Reserva rechazada',
        detail: 'Se registró el motivo formal de rechazo.',
        life: 3000
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'No se pudo rechazar');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenReadiness = async (reserva: ReservaExtraordinariaDTO) => {
    setDrawerOpen(true);
    setActionLoading(true);
    try {
      const audit = await academicAdapter.getReadinessAudit(reserva.id);
      setActiveAudit(audit);
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'Error al cargar auditoría');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRunReadinessAudit = async () => {
    if (!activeAudit) return;
    setActionLoading(true);
    try {
      const updated = await academicAdapter.runReadinessAudit(
        activeAudit.referencia_id
      );
      setActiveAudit(updated);
      toastRef.current?.show({
        severity: 'success',
        summary: 'Auditoría ejecutada',
        detail: `Operatividad verificada: ${updated.porcentaje_operatividad}%.`,
        life: 3000
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'Error al auditar preparación');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSearchAlternatives = async (payload: {
    fechaInicio: string;
    fechaFin: string;
    aforoMinimo: number;
  }) => {
    setActionLoading(true);
    try {
      const list = await academicAdapter.searchContingencyAlternatives(payload);
      setAlternatives(list);
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'Error al buscar alternativas');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <PageShell>
      <Toast ref={toastRef} />

      {loading ? (
        <ReservasLoadingSkeleton />
      ) : error ? (
        <ReservasErrorState error={error} onRetry={() => void loadData()} />
      ) : (
        <>
          <ReservasHeader
            loading={actionLoading}
            onNewReservation={() => {
              setPrefilledLabId(null);
              setFormOpen(true);
            }}
            onSearchAlternatives={() => setContingencyOpen(true)}
          />

          <CalendarFilterBar
            faculties={faculties}
            selectedFaculty={selectedFaculty}
            onSelectFaculty={setSelectedFaculty}
            labs={labs}
            selectedLabId={selectedLabId}
            onSelectLabId={setSelectedLabId}
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
          />

          {reservas.length === 0 ? (
            <ReservasEmptyState
              variant="first-use"
              onAction={() => setFormOpen(true)}
            />
          ) : filteredReservas.length === 0 && hasFilters ? (
            <ReservasEmptyState
              variant="no-results"
              onAction={() => {
                setSelectedFaculty('ALL');
                setSelectedLabId('ALL');
                setDateRange(null);
              }}
            />
          ) : (
            <div className="space-y-6">
              <LabScheduleCalendar reservas={filteredReservas} />
              <RequestsDataTable
                reservas={filteredReservas}
                actionLoading={actionLoading}
                onApprove={handleApprove}
                onReject={handleReject}
                onOpenReadiness={(r) => void handleOpenReadiness(r)}
              />
            </div>
          )}
        </>
      )}

      <ReservationFormDialog
        visible={formOpen}
        labs={labs}
        existingReservas={reservas}
        prefilledLabId={prefilledLabId}
        loading={actionLoading}
        onHide={() => setFormOpen(false)}
        onSubmit={handleCreateReservation}
      />

      <ReadinessAuditDrawer
        visible={drawerOpen}
        audit={activeAudit}
        loading={actionLoading}
        onHide={() => setDrawerOpen(false)}
        onRunAudit={handleRunReadinessAudit}
      />

      <ContingencyAlternativesDialog
        visible={contingencyOpen}
        loading={actionLoading}
        alternatives={alternatives}
        onHide={() => setContingencyOpen(false)}
        onSearch={handleSearchAlternatives}
        onSelectAlternative={(labId) => {
          setContingencyOpen(false);
          setPrefilledLabId(labId);
          setFormOpen(true);
        }}
      />
    </PageShell>
  );
}
