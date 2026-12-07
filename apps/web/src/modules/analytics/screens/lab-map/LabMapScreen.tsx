'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Skeleton } from 'primereact/skeleton';
import { Tooltip } from 'primereact/tooltip';
import type { OverlayPanel } from 'primereact/overlaypanel';
import { MapPin } from 'lucide-react';
import { EmptyState } from '@/shared/components/empty-state';
import { PageShell } from '@/shared/components/layout/PageShell';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';
import type { SystemErrorCode } from '@/shared/system-states/types';
import {
  iotMapAdapter,
  isIotMapAdapterError,
  type LabLayoutDTO,
  type LabWorkstationNodeDTO
} from '@/modules/analytics/adapters/iot-map.adapter';
import {
  obtenerSesionAnalytics,
  type CanonicalRole
} from '@/modules/analytics/adapters/analytics.adapter';
import { MapHeaderToolbar, type LabMapViewMode } from './MapHeaderToolbar';
import { Interactive2DCanvas } from './Interactive2DCanvas';
import { MapLegendCard } from './MapLegendCard';
import { WorkstationOverlay } from './WorkstationOverlay';
import { WorkstationTableFallback } from './WorkstationTableFallback';

export interface LabMapScreenProps {
  labId: string;
}

export function LabMapScreen({ labId }: LabMapScreenProps) {
  const toastRef = useRef<Toast | null>(null);
  const overlayRef = useRef<OverlayPanel | null>(null);
  const nodeRefs = useRef<Record<string, SVGGElement | null>>({});
  const lastTriggerIdRef = useRef<string | null>(null);

  const [role, setRole] = useState<CanonicalRole>('ADMIN');
  const [layout, setLayout] = useState<LabLayoutDTO | null>(null);
  const [draftPuestos, setDraftPuestos] = useState<LabWorkstationNodeDTO[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorState, setErrorState] = useState<{ code: SystemErrorCode; message: string; traceId?: string } | null>(null);

  const [viewMode, setViewMode] = useState<LabMapViewMode>('MAP');
  const [editMode, setEditMode] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [hasCoordErrors, setHasCoordErrors] = useState<boolean>(false);

  const [selectedWorkstation, setSelectedWorkstation] = useState<LabWorkstationNodeDTO | null>(null);
  const [mobileDialogOpen, setMobileDialogOpen] = useState<boolean>(false);

  const loadLayout = useCallback(async () => {
    setLoading(true);
    setErrorState(null);
    try {
      const sesion = obtenerSesionAnalytics('ADMIN');
      setRole(sesion.rol);
      const data = await iotMapAdapter.getLabLayout(labId);
      setLayout(data);
      setDraftPuestos(data.puestos);
    } catch (err) {
      if (isIotMapAdapterError(err)) {
        const mappedCode: SystemErrorCode =
          err.status === 403 || err.status === 404 || err.status === 500 || err.status === 502 ? err.status : 502;
        setErrorState({ code: mappedCode, message: err.message, traceId: err.traceId });
        toastRef.current?.show({
          severity: 'error',
          summary: 'Error al cargar mapa 2D',
          detail: `${err.message} (Ref: ${err.traceId})`,
          sticky: true
        });
      } else {
        setErrorState({ code: 500, message: 'Error inesperado al cargar la distribución del laboratorio.' });
      }
    } finally {
      setLoading(false);
    }
  }, [labId]);

  useEffect(() => {
    void loadLayout();
  }, [loadLayout]);

  const isDirty = useMemo(() => {
    if (!layout) return false;
    return draftPuestos.some((dp, idx) => {
      const orig = layout.puestos[idx];
      return orig && (orig.coordenadaX2d !== dp.coordenadaX2d || orig.coordenadaY2d !== dp.coordenadaY2d);
    });
  }, [layout, draftPuestos]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const handleEditModeChange = (next: boolean) => {
    if (!next && isDirty) {
      confirmDialog({
        message: 'Tienes cambios de coordenadas sin guardar. ¿Deseas descartarlos y salir del modo edición?',
        header: 'Cambios sin guardar',
        acceptLabel: 'Descartar cambios',
        rejectLabel: 'Seguir editando',
        acceptClassName: 'p-button-danger',
        accept: () => {
          if (layout) setDraftPuestos(layout.puestos);
          setEditMode(false);
        }
      });
      return;
    }
    setEditMode(next);
  };

  const handleUpdateCoordinates = useCallback((id: string, x: number, y: number) => {
    setDraftPuestos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, coordenadaX2d: x, coordenadaY2d: y } : p))
    );
  }, []);

  const handleSaveLayout = async () => {
    if (!layout || hasCoordErrors) return;
    setIsSaving(true);
    try {
      const updated = await iotMapAdapter.saveLabLayout(
        layout.laboratorioId,
        {
          version: layout.version,
          puestos: draftPuestos.map((p) => ({
            id: p.id,
            coordenadaX2d: p.coordenadaX2d,
            coordenadaY2d: p.coordenadaY2d
          }))
        },
        role
      );
      setLayout(updated);
      setDraftPuestos(updated.puestos);
      setEditMode(false);
      toastRef.current?.show({
        severity: 'success',
        summary: 'Layout actualizado',
        detail: `Se guardó la distribución física (v${updated.version}).`,
        life: 4000
      });
    } catch (err) {
      const detail = isIotMapAdapterError(err)
        ? `${err.message} (Ref: ${err.traceId})`
        : 'No se pudo guardar el layout 2D.';
      toastRef.current?.show({
        severity: 'error',
        summary: 'Error al guardar layout',
        detail,
        sticky: true
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectWorkstation = (node: LabWorkstationNodeDTO, anchorEl: HTMLElement | null) => {
    setSelectedWorkstation(node);
    lastTriggerIdRef.current = node.id;
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setMobileDialogOpen(true);
    } else if (anchorEl && overlayRef.current) {
      overlayRef.current.show(undefined as unknown as React.SyntheticEvent, anchorEl);
    }
  };

  const handleCloseOverlay = () => {
    setMobileDialogOpen(false);
    overlayRef.current?.hide();
    if (lastTriggerIdRef.current && nodeRefs.current[lastTriggerIdRef.current]) {
      nodeRefs.current[lastTriggerIdRef.current]?.focus();
    }
  };

  if (loading) {
    return (
      <PageShell>
        <Toast ref={toastRef} />
        <Skeleton width="100%" height="6.5rem" borderRadius="12px" />
        <Skeleton width="100%" height="32rem" borderRadius="12px" />
        <Skeleton width="100%" height="5rem" borderRadius="12px" />
      </PageShell>
    );
  }

  if (errorState) {
    return (
      <PageShell>
        <Toast ref={toastRef} />
        <ErrorScreen
          code={errorState.code}
          description={errorState.message}
          traceId={errorState.traceId}
          onRetry={() => void loadLayout()}
        />
      </PageShell>
    );
  }

  if (!layout || draftPuestos.length === 0) {
    const canConfigure = role === 'ADMIN' || role === 'RESPONSABLE_LAB';
    return (
      <PageShell>
        <Toast ref={toastRef} />
        <EmptyState
          variant="first-use"
          title="Esta sala aún no tiene configurado un mapa de distribución física"
          description="Configura la ubicación 2D de las estaciones de trabajo para habilitar la inspección visual y trazabilidad espacial."
          icon={<MapPin className="w-8 h-8 stroke-[1.5]" />}
          actionLabel={canConfigure ? 'Configurar puestos' : undefined}
          actionHref={canConfigure ? `/laboratorios/${labId}/estaciones` : undefined}
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <Toast ref={toastRef} />
      <ConfirmDialog />
      <Tooltip target=".ws-label-tooltip" position="top" />

      <MapHeaderToolbar
        codigoSala={layout.codigoSala}
        nombreLab={layout.nombreLab}
        pabellon={layout.pabellon}
        piso={layout.piso}
        version={layout.version}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        editMode={editMode}
        onEditModeChange={handleEditModeChange}
        isDirty={isDirty}
        isSaving={isSaving}
        onSaveLayout={() => void handleSaveLayout()}
        userRole={role}
        hasCoordinateErrors={hasCoordErrors}
      />

      {viewMode === 'MAP' ? (
        <Interactive2DCanvas
          width={layout.width}
          height={layout.height}
          puestos={draftPuestos}
          editMode={editMode}
          selectedId={selectedWorkstation?.id ?? null}
          onSelectWorkstation={handleSelectWorkstation}
          onUpdateCoordinates={handleUpdateCoordinates}
          onValidationErrorChange={setHasCoordErrors}
          nodeButtonRefs={nodeRefs}
        />
      ) : (
        <WorkstationTableFallback
          puestos={draftPuestos}
          onInspect={handleSelectWorkstation}
        />
      )}

      <MapLegendCard puestos={draftPuestos} />

      <WorkstationOverlay
        overlayRef={overlayRef}
        workstation={
          selectedWorkstation
            ? draftPuestos.find((p) => p.id === selectedWorkstation.id) ?? selectedWorkstation
            : null
        }
        mobileVisible={mobileDialogOpen}
        onClose={handleCloseOverlay}
      />
    </PageShell>
  );
}
