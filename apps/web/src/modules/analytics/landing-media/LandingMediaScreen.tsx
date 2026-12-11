'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { Toast } from 'primereact/toast';
import type { LandingMediaSlotStatusDto, LandingMediaUploadResultDto } from '@sgl-unsch/contracts';
import { PageShell } from '@/shared/components/layout/PageShell';
import { PageHeader } from '@/shared/components/page-header';
import { primeIcon } from '@/shared/components/prime-icon';
import { useSession } from '@/shared/providers/session-provider';
import { describeLandingMediaError, formatBytes, landingMediaAdapter } from './landing-media.adapter';
import { LandingMediaCard } from './LandingMediaCard';
import { ReplaceImageDialog } from './ReplaceImageDialog';

/**
 * `/imagenes-portal` — Imágenes del portal público (`/`). Solo ADMIN.
 * Lista todas las imágenes del landing y permite reemplazarlas (WebP optimizado en R2) o restaurar la original.
 */
export function LandingMediaScreen() {
  const toastRef = useRef<Toast>(null);
  const { status, session } = useSession();
  const isAdmin = session?.rol === 'ADMIN';

  const [slots, setSlots] = useState<LandingMediaSlotStatusDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<LandingMediaSlotStatusDto | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      setSlots(await landingMediaAdapter.listar());
    } catch (error) {
      setLoadError(describeLandingMediaError(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'authenticated' && isAdmin) void load();
    else if (status !== 'loading') setIsLoading(false);
  }, [status, isAdmin, load]);

  const onReplaced = (result: LandingMediaUploadResultDto) => {
    setSlots((prev) => prev.map((s) => (s.id === result.entry.slot ? { ...s, current: result.entry } : s)));
    toastRef.current?.show({
      severity: 'success',
      summary: 'Imagen publicada',
      detail: `${formatBytes(result.originalBytes)} → ${formatBytes(result.optimizedBytes)} en WebP.`,
      life: 5000
    });
  };

  const restore = (slot: LandingMediaSlotStatusDto) => {
    confirmDialog({
      header: 'Restaurar imagen original',
      message: `«${slot.label}» volverá a la imagen original del portal. La imagen subida dejará de mostrarse.`,
      acceptLabel: 'Restaurar',
      rejectLabel: 'Cancelar',
      defaultFocus: 'reject',
      accept: async () => {
        setRestoringId(slot.id);
        try {
          const restored = await landingMediaAdapter.restaurar(slot.id);
          setSlots((prev) => prev.map((s) => (s.id === restored.id ? { ...s, current: null } : s)));
          toastRef.current?.show({ severity: 'success', summary: 'Imagen restaurada', detail: slot.label, life: 4000 });
        } catch (error) {
          toastRef.current?.show({ severity: 'error', summary: 'No se pudo restaurar', detail: describeLandingMediaError(error), life: 6000 });
        } finally {
          setRestoringId(null);
        }
      }
    });
  };

  const personalizadas = slots.filter((s) => s.current).length;

  return (
    <PageShell>
      <Toast ref={toastRef} />
      <ConfirmDialog className="w-[95vw] max-w-[480px]" />
      <PageHeader
        title="Imágenes del portal"
        subtitle="Reemplaza las imágenes del portal público. Cada archivo se convierte a WebP optimizado y se publica sin redesplegar."
        onRefresh={isAdmin ? () => void load() : undefined}
        isRefreshing={isLoading}
        badges={
          isAdmin && !isLoading && !loadError ? (
            <span className="text-sm text-gray-600">
              {personalizadas} de {slots.length} personalizadas
            </span>
          ) : undefined
        }
      />

      {status !== 'loading' && !isAdmin ? (
        <Message
          severity="warn"
          text="Solo el administrador (ADMIN) puede gestionar las imágenes del portal público."
          className="w-full justify-start"
        />
      ) : null}

      {isAdmin && loadError ? (
        <div className="flex flex-col gap-3 rounded-brand border border-gray-200 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <Message severity="error" text={loadError} className="justify-start" />
          <Button type="button" label="Reintentar" icon={primeIcon('refresh')} onClick={() => void load()} className="min-h-[44px]" />
        </div>
      ) : null}

      {(status === 'loading' || (isAdmin && isLoading)) && !loadError ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Cargando imágenes">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-brand border border-gray-200 bg-card p-4">
              <Skeleton height="10rem" />
              <Skeleton width="60%" />
              <Skeleton width="90%" />
            </div>
          ))}
        </div>
      ) : null}

      {isAdmin && !isLoading && !loadError ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {slots.map((slot) => (
            <LandingMediaCard
              key={slot.id}
              slot={slot}
              busy={restoringId === slot.id}
              onReplace={setEditing}
              onRestore={restore}
            />
          ))}
        </div>
      ) : null}

      <ReplaceImageDialog slot={editing} onHide={() => setEditing(null)} onReplaced={onReplaced} />
    </PageShell>
  );
}
