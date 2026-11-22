'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import {
  BackgroundProcessingState,
  EmptyState,
  ErrorScreen,
  SkeletonScreen,
  SuccessState,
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
const EMPTY_VARIANTS: EmptyStateVariant[] = [
  'first-use',
  'no-results',
  'zero-inbox'
];
const SKELETON_VARIANTS: SkeletonVariant[] = [
  'cards',
  'table',
  'detail',
  'form'
];

export default function EstadosSistemaShowcasePage() {
  const [selectedEmpty, setSelectedEmpty] =
    useState<EmptyStateVariant>('first-use');
  const [selectedSkeleton, setSelectedSkeleton] =
    useState<SkeletonVariant>('cards');
  const [selectedError, setSelectedError] = useState<SystemErrorCode>(500);
  const [bgProgress, setBgProgress] = useState<number | null>(null);

  const triggerBlockingIndeterminate = () => {
    setGlobalBlockingLoader({
      active: true,
      message: 'Firmando acta institucional… No cierres esta ventana.',
      progress: null
    });
    window.setTimeout(() => {
      setGlobalBlockingLoader({ active: false });
    }, 2600);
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
    }, 900);
    window.setTimeout(() => {
      setGlobalBlockingLoader({
        active: true,
        message: 'Sincronizando lote patrimonial (progreso real)…',
        progress: 100
      });
    }, 1800);
    window.setTimeout(() => {
      setGlobalBlockingLoader({ active: false });
    }, 2400);
  };

  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Encabezado */}
        <header className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Tag value="MDES · M1 & M2" severity="success" rounded />
              <Tag value="15 Estados del Sistema" severity="info" rounded />
            </div>
            <h1 className="text-2xl font-bold text-brand-secondary">
              Catálogo Interactivo de Pantallas de Estado y Error (SGL-UNSCH)
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Validación en vivo de las 15 pantallas reactivas, animaciones SVG + CSS
              con tokens institucionales (<code>--brand-*</code> → <code>--motion-*</code>)
              y cableado HTTP / Error Boundaries.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/">
              <Button
                type="button"
                label="Ir al Inicio"
                severity="secondary"
                outlined
                size="small"
              />
            </Link>
            <Link href="/activos">
              <Button
                type="button"
                label="Ir al Dashboard"
                size="small"
                className="bg-brand-primary border-brand-primary text-white"
              />
            </Link>
          </div>
        </header>

        {/* Controles globales: Full-page Loader, Offline Banner y Force Update */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            1, 14 y 15 · Estados Globales Reactivos (Loader Bloqueante, Offline y Force Update)
          </h2>
          <p className="text-xs text-slate-600">
            Montados globalmente en <code>app/layout.tsx</code> mediante{' '}
            <code>&lt;SystemStateRuntime /&gt;</code>. Puedes dispararlos en tiempo real:
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              label="Probar Loader Indeterminado (2.5s)"
              size="small"
              onClick={triggerBlockingIndeterminate}
              className="bg-brand-primary border-brand-primary text-white text-xs"
            />
            <Button
              type="button"
              label="Probar Loader Progreso Real (25% → 100%)"
              size="small"
              severity="secondary"
              outlined
              onClick={triggerBlockingDeterminate}
              className="text-xs"
            />
            <Button
              type="button"
              label="Simular Caída de Red (Banner Offline)"
              size="small"
              severity="warning"
              outlined
              onClick={() => emitNetworkStatus(true)}
              className="text-xs"
            />
            <Button
              type="button"
              label="Restaurar Red (Online)"
              size="small"
              severity="success"
              outlined
              onClick={() => emitNetworkStatus(false)}
              className="text-xs"
            />
            <Button
              type="button"
              label="Simular Force Update (v9.0.0)"
              size="small"
              severity="danger"
              outlined
              onClick={() => emitForceUpdate('9.0.0')}
              className="text-xs"
            />
          </div>
        </section>

        {/* 2. Skeleton Screen */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                2 · Skeleton Screen (4 variantes geométricas)
              </h2>
              <p className="text-xs text-slate-600">
                Replica la geometría exacta de tarjetas, tablas, vistas de detalle y formularios.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {SKELETON_VARIANTS.map((v) => (
                <Button
                  key={v}
                  type="button"
                  label={v.toUpperCase()}
                  size="small"
                  severity={selectedSkeleton === v ? undefined : 'secondary'}
                  outlined={selectedSkeleton !== v}
                  onClick={() => setSelectedSkeleton(v)}
                  className="text-xs"
                />
              ))}
            </div>
          </div>
          <SkeletonScreen variant={selectedSkeleton} rows={3} />
        </section>

        {/* 3. Empty States (3 subtipos obligatorios) */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                3a, 3b y 3c · Empty States (3 subtipos obligatorios)
              </h2>
              <p className="text-xs text-slate-600">
                Alterna entre Primer uso (<code>first-use</code>), Sin resultados (
                <code>no-results</code>) y Bandeja limpia (<code>zero-inbox</code>).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {EMPTY_VARIANTS.map((v) => (
                <Button
                  key={v}
                  type="button"
                  label={v}
                  size="small"
                  severity={selectedEmpty === v ? undefined : 'secondary'}
                  outlined={selectedEmpty !== v}
                  onClick={() => setSelectedEmpty(v)}
                  className="text-xs"
                />
              ))}
            </div>
          </div>
          <EmptyState
            variant={selectedEmpty}
            entityName="activos de laboratorio"
            onAction={() => {}}
            secondaryActionLabel="Ver documentación"
            secondaryActionHref="/"
          />
        </section>

        {/* 4 y 5. Success State & Background Processing */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              4 · Confirmación / Éxito (Success State)
            </h2>
            <SuccessState
              title="Traslado patrimonial registrado"
              description="El acta de desplazamiento entre LA-18 y LA-30 fue firmada digitalmente."
              receiptCode="ACTA-UNSCH-2026-0412"
              summary={[
                { label: 'Laboratorio origen', value: 'LA-18 (Sistemas)' },
                { label: 'Laboratorio destino', value: 'LA-30 (Redes)' },
                { label: 'Equipos verificados', value: '12 unidades operativas' }
              ]}
              primaryAction={{ label: 'Continuar al inventario', href: '/activos' }}
              secondaryAction={{ label: 'Volver al inicio', href: '/' }}
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">
                5 · Procesamiento en Segundo Plano
              </h2>
              <div className="flex gap-2">
                <Button
                  type="button"
                  label="Indeterminado"
                  size="small"
                  outlined={bgProgress !== null}
                  onClick={() => setBgProgress(null)}
                  className="text-xs"
                />
                <Button
                  type="button"
                  label="65% Real"
                  size="small"
                  outlined={bgProgress === null}
                  onClick={() => setBgProgress(65)}
                  className="text-xs"
                />
              </div>
            </div>
            <BackgroundProcessingState
              jobName="Conciliación masiva de planilla SBN / MEF (2,450 bienes)"
              progress={bgProgress}
              continueHref="/activos"
              queueHref="/incidencias"
            />
          </div>
        </section>

        {/* 6 al 13. Errores HTTP 4xx y 5xx */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                6 al 13 · Pantallas de Error HTTP (400, 401, 403, 404, 429, 500, 502, 503, 504)
              </h2>
              <p className="text-xs text-slate-600">
                Previsualiza cada código o abre su ruta física dedicada.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ERROR_CODES.map((c) => (
                <Button
                  key={c}
                  type="button"
                  label={String(c)}
                  size="small"
                  severity={selectedError === c ? 'danger' : 'secondary'}
                  outlined={selectedError !== c}
                  onClick={() => setSelectedError(c)}
                  className="text-xs"
                />
              ))}
            </div>
          </div>

          <ErrorScreen
            code={selectedError}
            traceId="TRC-UNSCH-2026-9941"
            returnUrl="/laboratorios"
            retryAfterSeconds={15}
            estimatedReturn="Hoy a las 18:00 hrs (UTC-5)"
          />
        </section>
      </div>
    </main>
  );
}
