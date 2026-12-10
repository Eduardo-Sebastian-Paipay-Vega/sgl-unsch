'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Toast } from 'primereact/toast';
import {
  academicAdapter,
  type AcademicLabDTO,
  type AsistenciaRegistroDTO,
  type DespachoInsumoDTO,
  type GrupoPracticaDTO,
  type InsumoCatalogoDTO,
  type PuestoTrabajoDTO,
  type SesionPracticaDTO,
  type SimulationMode
} from '../../adapters/academic.adapter';
import { useDebounce } from '../../lib/hooks';
import { PageShell } from '@/shared/components/layout/PageShell';
import { showAcademicErrorToast } from '../../components/AcademicCommon';
import { SessionHeaderBar } from './SessionHeaderBar';
import { LabGroupFilterBar } from './LabGroupFilterBar';
import { LiveSeatsGrid } from './LiveSeatsGrid';
import { AttendanceDataTable } from './AttendanceDataTable';
import { SessionQRDialog } from './SessionQRDialog';
import { SupplyDispatchDialog } from './SupplyDispatchDialog';
import {
  AssignSeatDialog,
  CloseSessionDialog,
  StartSessionDialog
} from './SessionLifecycleDialogs';
import {
  PracticasEmptyState,
  PracticasErrorState,
  PracticasLoadingSkeleton
} from './PracticasFeedback';

export function PracticasScreen() {
  const searchParams = useSearchParams();
  const sim = (searchParams.get('simular') as SimulationMode) ?? null;
  const toastRef = useRef<Toast>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [labs, setLabs] = useState<AcademicLabDTO[]>([]);
  const [grupos, setGrupos] = useState<GrupoPracticaDTO[]>([]);
  const [insumos, setInsumos] = useState<InsumoCatalogoDTO[]>([]);

  const [selectedLabId, setSelectedLabId] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('2026-II');
  const [selectedGrupoId, setSelectedGrupoId] = useState('');
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText, 300);

  const [seats, setSeats] = useState<PuestoTrabajoDTO[]>([]);
  const [session, setSession] = useState<SesionPracticaDTO | null>(null);
  const [dispatches, setDispatches] = useState<DespachoInsumoDTO[]>([]);

  const [startDialogOpen, setStartDialogOpen] = useState(false);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [dispatchDialogOpen, setDispatchDialogOpen] = useState(false);
  const [seatToAssign, setSeatToAssign] = useState<PuestoTrabajoDTO | null>(null);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await academicAdapter.getPracticasBootstrap(sim);
      setLabs(data.labs);
      setGrupos(data.grupos);
      setInsumos(data.insumos);

      if (data.labs.length > 0) {
        const firstLab = data.labs[0].id;
        setSelectedLabId(firstLab);
        const firstGrupo =
          data.grupos.find((g) => g.laboratorio_id === firstLab)?.id ??
          data.grupos[0]?.id ??
          '';
        setSelectedGrupoId(firstGrupo);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [sim]);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  const loadLabSessionData = useCallback(
    async (labId: string, grupoId: string) => {
      if (!labId || !grupoId) {
        setSeats([]);
        setSession(null);
        setDispatches([]);
        return;
      }
      try {
        const data = await academicAdapter.getSeatsAndSession(labId, grupoId, sim);
        setSeats(data.seats);
        setSession(data.session);
        setDispatches(data.dispatches);
      } catch (err) {
        showAcademicErrorToast(toastRef, err, 'Error al cargar puestos y sesión');
      }
    },
    [sim]
  );

  useEffect(() => {
    if (!loading && selectedLabId && selectedGrupoId) {
      void loadLabSessionData(selectedLabId, selectedGrupoId);
    }
  }, [loading, selectedLabId, selectedGrupoId, loadLabSessionData]);

  const periods = useMemo(
    () => Array.from(new Set(grupos.map((g) => g.periodo_academico))),
    [grupos]
  );

  const filteredGrupos = useMemo(
    () =>
      grupos.filter(
        (g) =>
          g.laboratorio_id === selectedLabId &&
          g.periodo_academico === selectedPeriod
      ),
    [grupos, selectedLabId, selectedPeriod]
  );

  const currentLab = labs.find((l) => l.id === selectedLabId) ?? null;
  const currentGrupo = grupos.find((g) => g.id === selectedGrupoId) ?? null;

  const handleSelectLab = (labId: string) => {
    setSelectedLabId(labId);
    const matchingGrupo = grupos.find(
      (g) => g.laboratorio_id === labId && g.periodo_academico === selectedPeriod
    );
    setSelectedGrupoId(matchingGrupo?.id ?? '');
  };

  const filteredSeats = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return seats;
    return seats.filter(
      (s) =>
        s.etiqueta.toLowerCase().includes(q) ||
        s.asignado_estudiante?.codigo_estudiante.toLowerCase().includes(q) ||
        s.asignado_estudiante?.nombre_estudiante.toLowerCase().includes(q)
    );
  }, [seats, debouncedSearch]);

  const filteredAttendance = useMemo(() => {
    const list = session?.asistencias_detalle ?? [];
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (a) =>
        a.codigo_estudiante.toLowerCase().includes(q) ||
        a.nombre_estudiante.toLowerCase().includes(q) ||
        a.puesto_etiqueta.toLowerCase().includes(q)
    );
  }, [session?.asistencias_detalle, debouncedSearch]);

  const handleStartSession = async (payload: {
    temaPractica: string;
    guiaPracticaCodigo: string;
  }) => {
    if (!selectedGrupoId || !selectedLabId) return;
    setActionLoading(true);
    try {
      const opened = await academicAdapter.openSession({
        grupoId: selectedGrupoId,
        laboratorioId: selectedLabId,
        ...payload
      });
      setSession(opened);
      toastRef.current?.show({
        severity: 'success',
        summary: 'Sesión abierta',
        detail: `Se inició la sesión "${opened.tema_practica}".`,
        life: 3500
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'No se pudo abrir la sesión');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleCloseSession = async (incidenciasObservadas: string) => {
    if (!session) return;
    setActionLoading(true);
    try {
      const closed = await academicAdapter.closeSession({
        sessionId: session.id,
        incidenciasObservadas
      });
      setSession(closed);
      toastRef.current?.show({
        severity: 'success',
        summary: 'Sesión cerrada e inmovilizada',
        detail: 'La bitácora fue sellada con hash SHA-256 (RN-ACA-04).',
        life: 4000
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'No se pudo cerrar la sesión');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignSeat = async (payload: {
    codigoEstudiante: string;
    nombreEstudiante: string;
  }) => {
    if (!seatToAssign || !selectedGrupoId) return;
    setActionLoading(true);
    try {
      await academicAdapter.assignSeat({
        grupoId: selectedGrupoId,
        puestoId: seatToAssign.id,
        ...payload
      });
      await loadLabSessionData(selectedLabId, selectedGrupoId);
      toastRef.current?.show({
        severity: 'success',
        summary: 'Puesto asignado',
        detail: `${payload.nombreEstudiante} asignado a ${seatToAssign.etiqueta}.`,
        life: 3000
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'Conflicto de asignación');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleAttendance = async (
    record: AsistenciaRegistroDTO,
    presente: boolean
  ) => {
    if (!session) return;
    const prevSession = session;
    const optimistic: SesionPracticaDTO = {
      ...session,
      asistencias_detalle: session.asistencias_detalle.map((a) =>
        a.id === record.id
          ? {
              ...a,
              presente,
              metodo: presente ? 'MANUAL' : 'PENDIENTE',
              registrado_en: presente ? new Date().toISOString() : null
            }
          : a
      )
    };
    setSession(optimistic);

    try {
      const updated = await academicAdapter.markAttendance({
        sessionId: session.id,
        codigoEstudiante: record.codigo_estudiante,
        presente,
        metodo: 'MANUAL'
      });
      setSession(updated);
    } catch (err) {
      setSession(prevSession);
      showAcademicErrorToast(toastRef, err, 'No se pudo actualizar asistencia');
    }
  };

  const handleScanQrSubmit = async (qrOrCode: string) => {
    if (!session) return;
    try {
      const isToken = qrOrCode.startsWith('UNSCH-');
      const updated = await academicAdapter.markAttendance({
        sessionId: session.id,
        codigoEstudiante: isToken ? undefined : qrOrCode,
        qrToken: isToken ? qrOrCode : undefined,
        presente: true,
        metodo: 'QR'
      });
      setSession(updated);
      toastRef.current?.show({
        severity: 'success',
        summary: 'Asistencia QR registrada',
        detail: `Registro actualizado correctamente.`,
        life: 2500
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'Error en lectura QR');
    }
  };

  const handleRegenerateQr = async () => {
    if (!session) return;
    setActionLoading(true);
    try {
      const updated = await academicAdapter.regenerateQr(session.id);
      setSession(updated);
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'No se pudo regenerar QR');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSimulateStudentScan = async () => {
    if (!session) return;
    setActionLoading(true);
    try {
      const updated = await academicAdapter.markAttendance({
        sessionId: session.id,
        qrToken: session.qr_token,
        presente: true,
        metodo: 'QR'
      });
      setSession(updated);
      toastRef.current?.show({
        severity: 'info',
        summary: 'Escaneo QR simulado',
        detail: 'Se marcó la asistencia del siguiente estudiante pendiente.',
        life: 2500
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'No se pudo simular escaneo');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDispatchSupply = async (payload: {
    insumoId: string;
    cantidad: number;
    observacion: string;
  }) => {
    if (!session) return;
    setActionLoading(true);
    try {
      const res = await academicAdapter.dispatchSupply({
        sessionId: session.id,
        ...payload
      });
      setDispatches((prev) => [res.dispatch, ...prev]);
      setInsumos((prev) =>
        prev.map((i) =>
          i.id === payload.insumoId
            ? { ...i, stock_disponible: res.updatedStock }
            : i
        )
      );
      toastRef.current?.show({
        severity: 'success',
        summary: 'Insumo despachado',
        detail: `Se registraron ${payload.cantidad} ${res.dispatch.unidad} en kardex de sesión.`,
        life: 3000
      });
    } catch (err) {
      showAcademicErrorToast(toastRef, err, 'No se pudo despachar insumo');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportAttendance = () => {
    if (!session) return;
    const header = 'Codigo,Estudiante,Puesto,Presente,Metodo,Hora\n';
    const body = session.asistencias_detalle
      .map(
        (a) =>
          `"${a.codigo_estudiante}","${a.nombre_estudiante}","${a.puesto_etiqueta}",${a.presente ? 'SI' : 'NO'},"${a.metodo}","${a.registrado_en ?? ''}"`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `asistencia-${currentGrupo?.codigo_asignatura ?? 'practica'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageShell>
      <Toast ref={toastRef} />

      {loading ? (
        <PracticasLoadingSkeleton />
      ) : error ? (
        <PracticasErrorState error={error} onRetry={() => void loadBootstrap()} />
      ) : labs.length === 0 ? (
        <PracticasEmptyState
          variant="first-use"
          onAction={() => void loadBootstrap()}
        />
      ) : (
        <>
          <SessionHeaderBar
            lab={currentLab}
            grupo={currentGrupo}
            session={session}
            actionLoading={actionLoading}
            onOpenStartDialog={() => setStartDialogOpen(true)}
            onOpenCloseDialog={() => setCloseDialogOpen(true)}
            onOpenQrDialog={() => setQrDialogOpen(true)}
            onOpenDispatchDialog={() => setDispatchDialogOpen(true)}
            onExportAttendance={handleExportAttendance}
          />

          <LabGroupFilterBar
            labs={labs}
            selectedLabId={selectedLabId}
            onSelectLab={handleSelectLab}
            periods={periods}
            selectedPeriod={selectedPeriod}
            onSelectPeriod={setSelectedPeriod}
            grupos={filteredGrupos}
            selectedGrupoId={selectedGrupoId}
            onSelectGrupo={setSelectedGrupoId}
            searchQuery={searchText}
            onSearchChange={setSearchText}
          />

          {debouncedSearch.trim() &&
          filteredSeats.length === 0 &&
          filteredAttendance.length === 0 ? (
            <PracticasEmptyState
              variant="no-results"
              onAction={() => setSearchText('')}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5">
                <LiveSeatsGrid
                  seats={filteredSeats}
                  isSessionClosed={session?.estado === 'CERRADA'}
                  onSelectSeatForAssign={setSeatToAssign}
                />
              </div>
              <div className="lg:col-span-7">
                <AttendanceDataTable
                  rows={filteredAttendance}
                  sessionOpen={session?.estado === 'ABIERTA'}
                  sessionClosed={session?.estado === 'CERRADA'}
                  onToggleAttendance={handleToggleAttendance}
                  onScanQrSubmit={handleScanQrSubmit}
                />
              </div>
            </div>
          )}
        </>
      )}

      <StartSessionDialog
        visible={startDialogOpen}
        loading={actionLoading}
        onHide={() => setStartDialogOpen(false)}
        onConfirm={handleStartSession}
      />

      <CloseSessionDialog
        visible={closeDialogOpen}
        loading={actionLoading}
        onHide={() => setCloseDialogOpen(false)}
        onConfirm={handleCloseSession}
      />

      <AssignSeatDialog
        seat={seatToAssign}
        loading={actionLoading}
        onHide={() => setSeatToAssign(null)}
        onConfirm={handleAssignSeat}
      />

      <SessionQRDialog
        visible={qrDialogOpen}
        session={session}
        loading={actionLoading}
        onHide={() => setQrDialogOpen(false)}
        onRegenerateQr={handleRegenerateQr}
        onSimulateStudentScan={handleSimulateStudentScan}
      />

      <SupplyDispatchDialog
        visible={dispatchDialogOpen}
        insumos={insumos}
        recentDispatches={dispatches}
        loading={actionLoading}
        onHide={() => setDispatchDialogOpen(false)}
        onSubmitDispatch={handleDispatchSupply}
      />
    </PageShell>
  );
}
