'use client';
import { primeIcon } from '@/shared/components/prime-icon';
import { PageHeader } from '@/shared/components/page-header';
import { PageShell } from '@/shared/components/layout/PageShell';

/**
 * SCR-009 `/activos/[id]` — Ficha Integral 360° del activo.
 * RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074 · CU-ACT-15/14/10, CU-ANL-31, CU-ACT-64/57/74.
 *
 * Orquesta CMP-001 (cabecera persistente + resumen lateral), CMP-002 (TabView con
 * carga diferida por pestaña y `?tab=`), CMP-003..CMP-007 (paneles) y CMP-008
 * (Skeleton 360°, 404/403/error con traceId, Toast). Datos solo vía `assetsAdapter`.
 *
 * Simulación: `?simular=404|403|412|vacio|lento|error|red` · `?rol=TECNICO|…`.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Card } from 'primereact/card';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { Skeleton } from 'primereact/skeleton';
import { TabPanel, TabView, type TabViewTabChangeEvent } from 'primereact/tabview';
import { Toast } from 'primereact/toast';
import { describeError } from '../../adapters/adapter-core';
import {
  assetsAdapter,
  type ActivoDetalleDTO,
  type DepreciacionDTO,
  type EsquemaAtributosDTO,
  type EventoHistorialDTO,
  type MantenimientoDTO,
  type PaginaDTO,
  type QrEtiquetaDTO,
  type SesionContextoDTO
} from '../../adapters/assets.adapter';
import { EmptyState } from '@/shared/components/empty-state';
import { puedeEditar } from '../../lib/asset-state';
import { AssetHeader360 } from './AssetHeader360';
import { AssetSummaryAside } from './AssetSummaryAside';
import { AuditTimelinePanel } from './AuditTimelinePanel';
import { ChangeStateDialog } from './ChangeStateDialog';
import { AssetDetailSkeleton, AssetScreenError, TabErrorMessage, TabPanelSkeleton } from './DetailStates';
import { EconomicPanel } from './EconomicPanel';
import { GeneralAndTopologyPanel } from './GeneralAndTopologyPanel';
import { MANT_ROWS, MaintenancePanel } from './MaintenancePanel';
import { QrLabelViewerCard } from './QrLabelViewerCard';
import { ThreeAxisStatePanel } from './ThreeAxisStatePanel';
import { useLazyResource } from './useLazyResource';

const TABS = ['resumen', 'estado', 'qr', 'historial', 'mantenimiento', 'economica'] as const;
type TabKey = (typeof TABS)[number];

const TAB_META: Record<TabKey, { header: string; icon: string }> = {
  resumen: { header: 'Resumen', icon: 'id-card' },
  estado: { header: 'Estado (3 ejes)', icon: 'sliders-h' },
  qr: { header: 'Etiqueta QR', icon: 'qrcode' },
  historial: { header: 'Historial', icon: 'history' },
  mantenimiento: { header: 'Mantenimiento', icon: 'wrench' },
  economica: { header: 'Económica', icon: 'wallet' }
};

/** Roles que ven atributos sensibles (IP/MAC) y notas internas (RF-015). */
const ROLES_RESTRINGIDOS = ['ADMIN', 'RESPONSABLE_LAB'];

type MainState =
  | { status: 'loading' }
  | { status: 'ready'; activo: ActivoDetalleDTO }
  | { status: 'error'; error: unknown };

export function AssetDetailScreen() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useRef<Toast>(null);

  const rawTab = searchParams.get('tab');
  const tab: TabKey = (TABS as readonly string[]).includes(rawTab ?? '') ? (rawTab as TabKey) : 'resumen';
  const tabIndex = TABS.indexOf(tab);

  const [main, setMain] = useState<MainState>({ status: 'loading' });
  const [sesion, setSesion] = useState<SesionContextoDTO | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mantPage, setMantPage] = useState(1);

  /* ---------------------------- Carga principal ---------------------------- */
  useEffect(() => {
    const ctrl = new AbortController();
    setMain({ status: 'loading' });
    Promise.allSettled([assetsAdapter.obtenerActivo(id, { signal: ctrl.signal }), assetsAdapter.obtenerSesion({ signal: ctrl.signal })]).then(
      ([activoRes, sesionRes]) => {
        if (ctrl.signal.aborted) return;
        // Si la sesión falla, la ficha se muestra en solo lectura (sin acciones de edición).
        setSesion(sesionRes.status === 'fulfilled' ? sesionRes.value : null);
        if (activoRes.status === 'fulfilled') setMain({ status: 'ready', activo: activoRes.value });
        else setMain({ status: 'error', error: activoRes.reason });
      }
    );
    return () => ctrl.abort();
  }, [id, reloadNonce]);

  const activo = main.status === 'ready' ? main.activo : null;
  const rol = sesion?.rol;
  const canEdit = puedeEditar(rol);
  const canSeeRestricted = !!rol && ROLES_RESTRINGIDOS.includes(rol);

  /* --------------------- Recursos diferidos por pestaña --------------------- */
  const esquemaRes = useLazyResource<EsquemaAtributosDTO>(
    activo ? `${activo.tipo_laboratorio}` : null,
    tab === 'resumen',
    useCallback((_k, signal) => assetsAdapter.obtenerEsquema(activo!.tipo_laboratorio, { signal }), [activo])
  );
  const historialRes = useLazyResource<EventoHistorialDTO[]>(
    activo ? id : null,
    tab === 'historial',
    useCallback((_k, signal) => assetsAdapter.obtenerHistorial(id, { signal }), [id])
  );
  const mantRes = useLazyResource<PaginaDTO<MantenimientoDTO>>(
    activo ? `${id}:${mantPage}` : null,
    tab === 'mantenimiento',
    useCallback((_k, signal) => assetsAdapter.obtenerMantenimientos(id, mantPage, MANT_ROWS, { signal }), [id, mantPage])
  );
  const qrRes = useLazyResource<QrEtiquetaDTO>(
    activo ? id : null,
    tab === 'qr',
    useCallback((_k, signal) => assetsAdapter.obtenerQr(id, { signal }), [id])
  );
  const depRes = useLazyResource<DepreciacionDTO | null>(
    activo ? id : null,
    tab === 'economica',
    useCallback((_k, signal) => assetsAdapter.obtenerDepreciacion(id, { signal }), [id])
  );

  // Última página de tickets mostrada: se mantiene visible mientras carga la siguiente.
  const lastMant = useRef<PaginaDTO<MantenimientoDTO> | null>(null);
  if (mantRes.state.data) lastMant.current = mantRes.state.data;

  /* ------------------------------- Navegación ------------------------------- */
  const goTab = useCallback(
    (next: TabKey) => {
      const qs = new URLSearchParams(searchParams.toString());
      if (next === 'resumen') qs.delete('tab');
      else qs.set('tab', next);
      const query = qs.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const onTabChange = (e: TabViewTabChangeEvent) => goTab(TABS[e.index] ?? 'resumen');

  /* ------------------------------ Feedback UI ------------------------------ */
  const showActionError = useCallback((error: unknown) => {
    const d = describeError(error);
    toast.current?.show({
      severity: 'error',
      summary: d.summary,
      detail: d.traceId ? `${d.detail} (traceId: ${d.traceId})` : d.detail,
      sticky: true
    });
  }, []);

  const showSuccess = useCallback((summary: string, detail: string) => {
    toast.current?.show({ severity: 'success', summary, detail, life: 4500 });
  }, []);

  const applyActivo = useCallback((next: ActivoDetalleDTO) => setMain({ status: 'ready', activo: next }), []);

  const { invalidate: invalidateHistorial } = historialRes;
  const onStateApplied = useCallback(
    (actualizado: ActivoDetalleDTO, resumen: string) => {
      applyActivo(actualizado);
      invalidateHistorial(); // el historial debe reflejar el nuevo evento (INV-ACT-07)
      showSuccess('Estado actualizado', resumen);
    },
    [applyActivo, invalidateHistorial, showSuccess]
  );

  const onReloadVersion = useCallback(
    (actual: ActivoDetalleDTO) => {
      applyActivo(actual);
      toast.current?.show({
        severity: 'info',
        summary: 'Versión actual cargada',
        detail: `La ficha muestra la versión v${actual.version}. Revisa el destino y vuelve a confirmar.`,
        life: 4500
      });
    },
    [applyActivo]
  );

  const openChangeState = useCallback(() => {
    goTab('estado');
    setDialogOpen(true);
  }, [goTab]);

  const tabPanels = useMemo(() => TABS.map((t) => ({ key: t, ...TAB_META[t] })), []);

  /* --------------------------------- Render -------------------------------- */
  if (main.status === 'loading') return <AssetDetailSkeleton />;
  if (main.status === 'error') return <AssetScreenError error={main.error} onRetry={() => setReloadNonce((n) => n + 1)} />;

  const a = main.activo;

  const renderPanel = (t: TabKey): React.ReactNode => {
    switch (t) {
      case 'resumen':
        return (
          <GeneralAndTopologyPanel
            activo={a}
            esquema={esquemaRes.state}
            onRetryEsquema={() => esquemaRes.reload(a.tipo_laboratorio)}
            canSeeRestricted={canSeeRestricted}
          />
        );
      case 'estado':
        return <ThreeAxisStatePanel activo={a} canEdit={canEdit} onChangeCondicion={() => setDialogOpen(true)} />;
      case 'qr': {
        const s = qrRes.state;
        if (s.status === 'error') return <TabErrorMessage error={s.error} what="la etiqueta QR" onRetry={() => qrRes.reload(id)} />;
        if (s.status !== 'success' || !s.data)
          return (
            <Card className="mx-auto w-full max-w-xl shadow-sm">
              <div className="flex flex-col items-center gap-4" role="status" aria-busy="true">
                <span className="sr-only">Cargando la etiqueta QR…</span>
                <Skeleton width="15rem" height="17rem" />
                <Skeleton width="10rem" height="1.25rem" />
                <Skeleton width="100%" height="2.75rem" />
              </div>
            </Card>
          );
        return (
          <QrLabelViewerCard
            qr={s.data}
            onActionError={showActionError}
            onCopied={() => showSuccess('Enlace copiado', 'La URL pública de la ficha está en el portapapeles.')}
          />
        );
      }
      case 'historial': {
        const s = historialRes.state;
        if (s.status === 'error') return <TabErrorMessage error={s.error} what="el historial" onRetry={() => historialRes.reload(id)} />;
        if (s.status !== 'success' || !s.data) return <TabPanelSkeleton rows={4} label="Cargando el historial…" />;
        if (s.data.length === 0)
          return (
            <EmptyState
              title="Sin eventos de traslado"
              description="Este activo aún no registra traslados, cambios de custodia ni cambios de estado (RF-031)."
            />
          );
        return <AuditTimelinePanel eventos={s.data} />;
      }
      case 'mantenimiento': {
        const s = mantRes.state;
        if (s.status === 'error')
          return <TabErrorMessage error={s.error} what="los mantenimientos" onRetry={() => mantRes.reload(`${id}:${mantPage}`)} />;
        const pagina = s.data ?? lastMant.current;
        if (!pagina) return <TabPanelSkeleton rows={5} label="Cargando los mantenimientos…" />;
        if (pagina.total === 0)
          return (
            <EmptyState
              title="Sin incidencias registradas"
              description="No hay tickets de incidencia ni mantenimientos asociados a este activo (RF-057)."
            />
          );
        return <MaintenancePanel pagina={pagina} page={mantPage} loading={s.status !== 'success'} onPageChange={setMantPage} />;
      }
      case 'economica': {
        const s = depRes.state;
        if (s.status === 'error') return <TabErrorMessage error={s.error} what="la valoración económica" onRetry={() => depRes.reload(id)} />;
        if (s.status !== 'success') return <TabPanelSkeleton rows={3} label="Cargando la valoración económica…" />;
        if (!s.data)
          return (
            <EmptyState
              title="Sin datos de adquisición"
              description="Falta el valor o la vida útil del bien para calcular la depreciación lineal (Release 2, RF-057)."
            />
          );
        return <EconomicPanel dep={s.data} />;
      }
    }
  };

  return (
    <PageShell>
      <Toast ref={toast} position="top-right" />
      <ConfirmDialog />

      <PageHeader
        title="Ficha Técnica 360° del Activo"
        subtitle={`${a.categoria_nombre} · ${a.codigo_institucional}`}
      />

      <AssetHeader360
        activo={a}
        canEdit={canEdit}
        onShowQr={() => goTab('qr')}
        onShowEstado={openChangeState}
        onReportIncident={() => router.push('/incidencias')}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {/* renderActiveOnly = true (por defecto en 10.9.9): solo se monta la pestaña activa. */}
          <TabView
            activeIndex={tabIndex}
            onTabChange={onTabChange}
            scrollable
            renderActiveOnly
            panelContainerClassName="px-0 pt-4 pb-0 bg-transparent"
          >
            {tabPanels.map((p) => (
              <TabPanel key={p.key} header={p.header} leftIcon={primeIcon(p.icon, 'mr-2')}>
                {tab === p.key ? renderPanel(p.key) : null}
              </TabPanel>
            ))}
          </TabView>
        </div>
        <aside aria-label="Resumen del activo" className="lg:pt-0">
          <AssetSummaryAside activo={a} />
        </aside>
      </div>

      <ChangeStateDialog
        visible={dialogOpen}
        activo={a}
        onHide={() => setDialogOpen(false)}
        onApplied={onStateApplied}
        onReloadVersion={onReloadVersion}
        onActionError={showActionError}
      />
    </PageShell>
  );
}
