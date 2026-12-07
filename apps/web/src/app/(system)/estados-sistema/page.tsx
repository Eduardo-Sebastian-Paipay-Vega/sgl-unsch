'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { TabPanel, TabView } from 'primereact/tabview';
import { Tag } from 'primereact/tag';
import {
  BackgroundProcessingState,
  EmptyState,
  ErrorScreen,
  OfflineIndicator,
  SkeletonScreen,
  SuccessState,
  SystemStateLayout,
  emitForceUpdate,
  emitNetworkStatus,
  setGlobalBlockingLoader,
  type EmptyStateVariant,
  type SkeletonVariant,
  type SystemErrorCode
} from '@/shared/system-states';

const ERROR_CODES: SystemErrorCode[] = [
  400, 401, 403, 404, 429, 500, 502, 503, 504
];

const EMPTY_VARIANTS: Array<{ value: EmptyStateVariant; label: string }> = [
  { value: 'first-use', label: 'Primer uso' },
  { value: 'no-results', label: 'Sin resultados' },
  { value: 'zero-inbox', label: 'Bandeja limpia' }
];

const SKELETON_VARIANTS: SkeletonVariant[] = [
  'cards',
  'table',
  'detail',
  'form'
];

export default function EstadosSistemaShowcasePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(0);
  const [selectedError, setSelectedError] = useState<SystemErrorCode>(500);
  const [selectedEmpty, setSelectedEmpty] =
    useState<EmptyStateVariant>('first-use');
  const [selectedSkeleton, setSelectedSkeleton] =
    useState<SkeletonVariant>('cards');
  const [loaderPreviewMode, setLoaderPreviewMode] = useState<
    'skeleton' | 'fullpage'
  >('skeleton');
  const [bgProgress, setBgProgress] = useState<number | null>(45);
  const [offlineMode, setOfflineMode] = useState<'fullscreen' | 'cached'>(
    'fullscreen'
  );

  const triggerBlockingIndeterminate = () => {
    setGlobalBlockingLoader({
      active: true,
      message: 'Firmando acta institucional… No cierres esta ventana.',
      progress: null
    });
    window.setTimeout(() => {
      setGlobalBlockingLoader({ active: false });
    }, 2400);
  };

  const triggerBlockingDeterminate = () => {
    setGlobalBlockingLoader({
      active: true,
      message: 'Sincronizando lote patrimonial (progreso real)…',
      progress: 25
    });
    window.setTimeout(() => {
      setGlobalBlockingLoader({
        active: true,
        message: 'Sincronizando lote patrimonial (progreso real)…',
        progress: 70
      });
    }, 800);
    window.setTimeout(() => {
      setGlobalBlockingLoader({
        active: true,
        message: 'Sincronizando lote patrimonial (progreso real)…',
        progress: 100
      });
    }, 1600);
    window.setTimeout(() => {
      setGlobalBlockingLoader({ active: false });
    }, 2200);
  };

  return (
    <main className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* CMP-001 CatalogHeader */}
        <Card className="border border-border shadow-sm rounded-2xl">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Tag value="SCR-050 · Auditoría Visual" severity="info" rounded />
                <Tag value="15 Estados del Sistema" severity="secondary" rounded />
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                Catálogo de Pantallas de Estado y Error (SGL-UNSCH)
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
                Vista interna de referencia para validar las 15 pantallas del
                sistema, ilustraciones MDES SVG/CSS con tokens institucionales y
                contratos RFC 9457. Uso restringido a auditoría técnica y QA (no
                expuesta en navegación pública de producción).
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Button
                type="button"
                label="Ir al inicio"
                severity="secondary"
                outlined
                onClick={() => router.push('/')}
                className="min-h-[44px] text-sm font-semibold"
              />
              <Button
                type="button"
                label="Ir al Dashboard"
                onClick={() => router.push('/activos')}
                className="min-h-[44px] bg-brand-primary border-brand-primary hover:bg-brand-primary-dark text-primary-foreground text-sm font-semibold"
              />
            </div>
          </div>
        </Card>

        {/* CMP-002 StateCategoryTabs & CMP-003 LiveStatePreview */}
        <section aria-label="Categorías de estados del sistema">
          <TabView
            activeIndex={activeTab}
            onTabChange={(e) => setActiveTab(e.index)}
            scrollable
          >
            {/* 1. Errores HTTP (400..504) */}
            <TabPanel header="Errores HTTP (400–504)">
              <div className="space-y-6 pt-2">
                <div className="flex flex-wrap gap-2">
                  {ERROR_CODES.map((code) => (
                    <Button
                      key={code}
                      type="button"
                      label={`HTTP ${code}`}
                      size="small"
                      severity={selectedError === code ? undefined : 'secondary'}
                      outlined={selectedError !== code}
                      onClick={() => setSelectedError(code)}
                      className="min-h-[44px] text-xs font-semibold tabular-nums"
                    />
                  ))}
                </div>

                <div className="bg-muted/50 border border-border rounded-2xl p-2 sm:p-4">
                  <ErrorScreen
                    code={selectedError}
                    traceId={`REQ-UNSCH-2026-${selectedError}`}
                    returnUrl="/activos"
                    retryAfterSeconds={15}
                    estimatedReturn="Hoy · 23:30 h"
                    previewMode
                    onRetry={
                      selectedError === 502 || selectedError === 504
                        ? undefined
                        : () => {}
                    }
                  />
                </div>
              </div>
            </TabPanel>

            {/* 2. Empty States */}
            <TabPanel header="Estados Vacíos (3)">
              <div className="space-y-6 pt-2">
                <div className="flex flex-wrap gap-2">
                  {EMPTY_VARIANTS.map((item) => (
                    <Button
                      key={item.value}
                      type="button"
                      label={item.label}
                      size="small"
                      severity={
                        selectedEmpty === item.value ? undefined : 'secondary'
                      }
                      outlined={selectedEmpty !== item.value}
                      onClick={() => setSelectedEmpty(item.value)}
                      className="min-h-[44px] text-xs font-semibold"
                    />
                  ))}
                </div>

                <div className="bg-muted/50 border border-border rounded-2xl p-2 sm:p-4">
                  <EmptyState
                    variant={selectedEmpty}
                    entityName="activos de laboratorio"
                    onAction={() => {}}
                    secondaryActionLabel="Ir al inicio"
                    secondaryActionHref="/"
                  />
                </div>
              </div>
            </TabPanel>

            {/* 3. Loaders & Skeletons */}
            <TabPanel header="Carga y Skeletons">
              <div className="space-y-6 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      label="Skeleton Screen"
                      size="small"
                      severity={
                        loaderPreviewMode === 'skeleton'
                          ? undefined
                          : 'secondary'
                      }
                      outlined={loaderPreviewMode !== 'skeleton'}
                      onClick={() => setLoaderPreviewMode('skeleton')}
                      className="min-h-[44px] text-xs font-semibold"
                    />
                    <Button
                      type="button"
                      label="Full-Page Loader"
                      size="small"
                      severity={
                        loaderPreviewMode === 'fullpage'
                          ? undefined
                          : 'secondary'
                      }
                      outlined={loaderPreviewMode !== 'fullpage'}
                      onClick={() => setLoaderPreviewMode('fullpage')}
                      className="min-h-[44px] text-xs font-semibold"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      label="Disparar Loader Global (2.4s)"
                      size="small"
                      severity="secondary"
                      outlined
                      onClick={triggerBlockingIndeterminate}
                      className="min-h-[44px] text-xs font-semibold"
                    />
                    <Button
                      type="button"
                      label="Disparar Progreso (25%→100%)"
                      size="small"
                      severity="secondary"
                      outlined
                      onClick={triggerBlockingDeterminate}
                      className="min-h-[44px] text-xs font-semibold"
                    />
                  </div>
                </div>

                {loaderPreviewMode === 'skeleton' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {SKELETON_VARIANTS.map((v) => (
                        <Button
                          key={v}
                          type="button"
                          label={v.toUpperCase()}
                          size="small"
                          severity={
                            selectedSkeleton === v ? undefined : 'secondary'
                          }
                          outlined={selectedSkeleton !== v}
                          onClick={() => setSelectedSkeleton(v)}
                          className="min-h-[44px] text-xs font-semibold"
                        />
                      ))}
                    </div>
                    <SkeletonScreen variant={selectedSkeleton} rows={4} />
                  </div>
                ) : (
                  <div className="bg-muted/50 border border-border rounded-2xl p-4">
                    <SystemStateLayout
                      compact
                      illustration="loader"
                      badgeText="Cargando"
                      badgeSeverity="info"
                      title="Validando inventario institucional…"
                      description="Vista previa en línea del indicador de carga. Usa los botones superiores para disparar el overlay bloqueante global."
                    />
                  </div>
                )}
              </div>
            </TabPanel>

            {/* 4. Éxito y Procesamiento en Segundo Plano */}
            <TabPanel header="Éxito y Segundo Plano">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
                <div className="bg-muted/50 border border-border rounded-2xl p-2 sm:p-4">
                  <SuccessState
                    title="Traslado patrimonial registrado"
                    description="El acta de desplazamiento entre LA-18 y LA-30 fue firmada digitalmente."
                    receiptCode="ACTA-UNSCH-2026-0412"
                    primaryAction={{ label: 'Ver detalle', href: '/activos' }}
                    secondaryAction={{ label: 'Ir al inicio', href: '/' }}
                  />
                </div>

                <div className="bg-muted/50 border border-border rounded-2xl p-2 sm:p-4 space-y-4">
                  <div className="flex flex-wrap gap-2 justify-center pt-2">
                    <Button
                      type="button"
                      label="Progreso 45%"
                      size="small"
                      severity="secondary"
                      outlined
                      onClick={() => setBgProgress(45)}
                      className="min-h-[44px] text-xs font-semibold"
                    />
                    <Button
                      type="button"
                      label="Progreso 90%"
                      size="small"
                      severity="secondary"
                      outlined
                      onClick={() => setBgProgress(90)}
                      className="min-h-[44px] text-xs font-semibold"
                    />
                    <Button
                      type="button"
                      label="Indeterminado"
                      size="small"
                      severity="secondary"
                      outlined
                      onClick={() => setBgProgress(null)}
                      className="min-h-[44px] text-xs font-semibold"
                    />
                  </div>

                  <BackgroundProcessingState
                    jobName="Reporte SUNEDU / ICACIT"
                    estimatedNote="Compilando evidencias de mantenimiento y calibración en segundo plano."
                    progress={bgProgress}
                    onContinueWorking={() => {}}
                  />
                </div>
              </div>
            </TabPanel>

            {/* 5. Offline & Force Update */}
            <TabPanel header="Offline y Force Update">
              <div className="space-y-6 pt-2">
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    label="Modo Sin Caché"
                    size="small"
                    severity={
                      offlineMode === 'fullscreen' ? undefined : 'secondary'
                    }
                    outlined={offlineMode !== 'fullscreen'}
                    onClick={() => setOfflineMode('fullscreen')}
                    className="min-h-[44px] text-xs font-semibold"
                  />
                  <Button
                    type="button"
                    label="Modo Caché Lectura"
                    size="small"
                    severity={offlineMode === 'cached' ? undefined : 'secondary'}
                    outlined={offlineMode !== 'cached'}
                    onClick={() => setOfflineMode('cached')}
                    className="min-h-[44px] text-xs font-semibold"
                  />
                  <Button
                    type="button"
                    label="Simular Banner Offline"
                    size="small"
                    severity="warning"
                    outlined
                    onClick={() => emitNetworkStatus(true)}
                    className="min-h-[44px] text-xs font-semibold"
                  />
                  <Button
                    type="button"
                    label="Restaurar Red"
                    size="small"
                    severity="success"
                    outlined
                    onClick={() => emitNetworkStatus(false)}
                    className="min-h-[44px] text-xs font-semibold"
                  />
                  <Button
                    type="button"
                    label="Simular Force Update (v9.0.0)"
                    size="small"
                    severity="danger"
                    outlined
                    onClick={() => emitForceUpdate('9.0.0')}
                    className="min-h-[44px] text-xs font-semibold"
                  />
                </div>

                <div className="bg-muted/50 border border-border rounded-2xl p-2 sm:p-4">
                  <OfflineIndicator
                    fullScreen
                    forceVisible
                    cachedMode={offlineMode === 'cached'}
                  />
                </div>
              </div>
            </TabPanel>
          </TabView>
        </section>
      </div>
    </main>
  );
}
