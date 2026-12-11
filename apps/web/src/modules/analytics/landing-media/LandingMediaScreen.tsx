'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { TabPanel, TabView } from 'primereact/tabview';
import { Toast } from 'primereact/toast';
import {
  LANDING_MEDIA_FIXED_SLOT_IDS,
  type LandingMediaCollectionId,
  type LandingMediaCollectionStatusDto,
  type LandingMediaItem,
  type LandingMediaSlotStatusDto,
  type LandingMediaUploadResultDto
} from '@sgl-unsch/contracts';
import { PageShell } from '@/shared/components/layout/PageShell';
import { PageHeader } from '@/shared/components/page-header';
import { primeIcon } from '@/shared/components/prime-icon';
import { useSession } from '@/shared/providers/session-provider';
import {
  describeLandingMediaError,
  formatBytes,
  isRevisionConflict,
  landingMediaAdapter
} from './landing-media.adapter';
import { LandingMediaCard } from './LandingMediaCard';
import { LandingMediaCollectionSection } from './LandingMediaCollectionSection';
import {
  LandingMediaItemDialog,
  type LandingMediaItemDialogState,
  type LandingMediaItemOutcome,
  type LandingMediaItemSubmit
} from './LandingMediaItemDialog';
import { ReplaceImageDialog } from './ReplaceImageDialog';

/** Orden de pestañas (W7): Portada · Capturas de escritorio · Capturas móvil · Identidad (slots únicos). */
const IDENTITY_TAB_INDEX = 3;

const CONFLICT_MESSAGE = 'Otro administrador cambió esta sección. Se recargó con los datos vigentes; revisa y repite el cambio.';

function GridSkeleton({ label }: { label: string }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label={label}>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-brand border border-gray-200 bg-card p-4">
          <Skeleton height="10rem" />
          <Skeleton width="60%" />
          <Skeleton width="90%" />
        </div>
      ))}
    </div>
  );
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col gap-3 rounded-brand border border-gray-200 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <Message severity="error" text={message} className="justify-start" />
      <Button type="button" label="Reintentar" icon={primeIcon('refresh')} onClick={onRetry} className="min-h-[44px]" />
    </div>
  );
}

/**
 * `/imagenes-portal` — Imágenes del portal público (`/`). Solo ADMIN.
 * Portada y capturas son colecciones de varias imágenes (carrusel); el patrón andino y el logotipo siguen siendo
 * imágenes únicas. Las colecciones se escriben con `If-Match` (revisión del manifiesto): un 412 recarga la sección.
 */
export function LandingMediaScreen() {
  const toastRef = useRef<Toast>(null);
  const { status, session } = useSession();
  const isAdmin = session?.rol === 'ADMIN';

  const [activeTab, setActiveTab] = useState(0);

  const [collections, setCollections] = useState<LandingMediaCollectionStatusDto[]>([]);
  const [collectionsLoading, setCollectionsLoading] = useState(true);
  const [collectionsError, setCollectionsError] = useState<string | null>(null);
  /** Revisión vigente del manifiesto: se envía en `If-Match` y se actualiza con cada respuesta. */
  const revisionRef = useRef(0);
  const [pending, setPending] = useState(false);
  const [dialog, setDialog] = useState<LandingMediaItemDialogState | null>(null);

  const [slots, setSlots] = useState<LandingMediaSlotStatusDto[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [editingSlot, setEditingSlot] = useState<LandingMediaSlotStatusDto | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const loadCollections = useCallback(async () => {
    setCollectionsLoading(true);
    setCollectionsError(null);
    try {
      const list = await landingMediaAdapter.listarColecciones();
      setCollections(list);
      revisionRef.current = list[0]?.revision ?? 0;
    } catch (error) {
      setCollectionsError(describeLandingMediaError(error));
    } finally {
      setCollectionsLoading(false);
    }
  }, []);

  const loadSlots = useCallback(async () => {
    setSlotsLoading(true);
    setSlotsError(null);
    try {
      const all = await landingMediaAdapter.listar();
      setSlots(all.filter((s) => (LANDING_MEDIA_FIXED_SLOT_IDS as readonly string[]).includes(s.id)));
    } catch (error) {
      setSlotsError(describeLandingMediaError(error));
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  const loadAll = useCallback(() => {
    void loadCollections();
    void loadSlots();
  }, [loadCollections, loadSlots]);

  useEffect(() => {
    if (status === 'authenticated' && isAdmin) loadAll();
    else if (status !== 'loading') {
      setCollectionsLoading(false);
      setSlotsLoading(false);
    }
  }, [status, isAdmin, loadAll]);

  const toast = (severity: 'success' | 'error' | 'warn', summary: string, detail?: string, life = 5000) =>
    toastRef.current?.show({ severity, summary, detail, life });

  /** Aplica la colección devuelta por la API y adopta su nueva revisión. */
  const applyCollection = (next: LandingMediaCollectionStatusDto) => {
    revisionRef.current = next.revision;
    setCollections((prev) => prev.map((c) => (c.id === next.id ? next : c)));
  };

  /**
   * Ejecuta una escritura con la revisión vigente. Ante un 412 avisa, recarga las colecciones y devuelve `conflict`;
   * cualquier otro error se propaga a quien llama.
   */
  const runWrite = async <T,>(
    action: (revision: number) => Promise<T>
  ): Promise<{ conflict: false; value: T } | { conflict: true }> => {
    setPending(true);
    try {
      return { conflict: false, value: await action(revisionRef.current) };
    } catch (error) {
      if (isRevisionConflict(error)) {
        toast('warn', 'Otro administrador cambió esta sección', CONFLICT_MESSAGE, 8000);
        await loadCollections();
        return { conflict: true };
      }
      throw error;
    } finally {
      setPending(false);
    }
  };

  const submitDialog = async (
    state: LandingMediaItemDialogState,
    values: LandingMediaItemSubmit
  ): Promise<LandingMediaItemOutcome> => {
    const coleccion = state.collection.id;
    const itemId = state.item?.id;
    const outcome = await runWrite(async (revision) => {
      if (state.mode === 'add' && values.file && values.fields) {
        return landingMediaAdapter.agregarItem(coleccion, values.file, values.fields, revision);
      }
      if (state.mode === 'replace' && values.file && itemId) {
        return landingMediaAdapter.reemplazarArchivoItem(coleccion, itemId, values.file, revision);
      }
      if (state.mode === 'edit' && values.fields && itemId) {
        return landingMediaAdapter.editarItem(coleccion, itemId, values.fields, revision);
      }
      throw new Error('Faltan datos para completar la operación.');
    });
    if (outcome.conflict) return { status: 'conflict' };

    const value = outcome.value;
    if ('collection' in value) {
      applyCollection(value.collection);
      toast(
        'success',
        state.mode === 'add' ? 'Imagen agregada' : 'Archivo reemplazado',
        `${formatBytes(value.originalBytes)} → ${formatBytes(value.optimizedBytes)} en WebP.`
      );
      return { status: 'ok', upload: value };
    }
    applyCollection(value);
    toast('success', 'Datos actualizados', state.collection.label, 4000);
    return { status: 'ok' };
  };

  const move = async (collection: LandingMediaCollectionStatusDto, item: LandingMediaItem, direction: -1 | 1) => {
    const ids = collection.items.map((i) => i.id);
    const from = ids.indexOf(item.id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to]!, ids[from]!];
    try {
      const outcome = await runWrite((revision) => landingMediaAdapter.reordenar(collection.id, ids, revision));
      if (!outcome.conflict) applyCollection(outcome.value);
    } catch (error) {
      toast('error', 'No se pudo reordenar', describeLandingMediaError(error), 6000);
    }
  };

  const remove = (collection: LandingMediaCollectionStatusDto, item: LandingMediaItem) => {
    confirmDialog({
      header: 'Eliminar imagen',
      message: `La imagen «${item.pie ?? item.alt}» dejará de mostrarse en «${collection.label}».${
        collection.items.length === 1 ? ' Al quedar la colección vacía, el portal usará las imágenes por defecto.' : ''
      }`,
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: async () => {
        try {
          const outcome = await runWrite((revision) => landingMediaAdapter.eliminarItem(collection.id, item.id, revision));
          if (!outcome.conflict) {
            applyCollection(outcome.value);
            toast('success', 'Imagen eliminada', collection.label, 4000);
          }
        } catch (error) {
          toast('error', 'No se pudo eliminar', describeLandingMediaError(error), 6000);
        }
      }
    });
  };

  const onSlotReplaced = (result: LandingMediaUploadResultDto) => {
    setSlots((prev) => prev.map((s) => (s.id === result.entry.slot ? { ...s, current: result.entry } : s)));
    toast('success', 'Imagen publicada', `${formatBytes(result.originalBytes)} → ${formatBytes(result.optimizedBytes)} en WebP.`);
  };

  const restoreSlot = (slot: LandingMediaSlotStatusDto) => {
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
          toast('success', 'Imagen restaurada', slot.label, 4000);
        } catch (error) {
          toast('error', 'No se pudo restaurar', describeLandingMediaError(error), 6000);
        } finally {
          setRestoringId(null);
        }
      }
    });
  };

  const isLoading = collectionsLoading || slotsLoading;
  const personalizadas =
    collections.reduce((n, c) => n + c.items.length, 0) + slots.filter((s) => s.current).length;

  const collectionPanel = (id: LandingMediaCollectionId) => {
    if (status === 'loading' || collectionsLoading) return <GridSkeleton label="Cargando imágenes" />;
    if (collectionsError) return <LoadError message={collectionsError} onRetry={() => void loadCollections()} />;
    const collection = collections.find((c) => c.id === id);
    if (!collection) {
      return <Message severity="warn" text="La API no devolvió esta colección." className="w-full justify-start" />;
    }
    return (
      <LandingMediaCollectionSection
        collection={collection}
        busy={pending}
        onAdd={() => setDialog({ mode: 'add', collection })}
        onEdit={(item) => setDialog({ mode: 'edit', collection, item })}
        onReplaceFile={(item) => setDialog({ mode: 'replace', collection, item })}
        onMove={(item, direction) => void move(collection, item, direction)}
        onDelete={(item) => remove(collection, item)}
      />
    );
  };

  return (
    <PageShell>
      <Toast ref={toastRef} />
      <ConfirmDialog className="w-[95vw] max-w-[480px]" />
      <PageHeader
        title="Imágenes del portal"
        subtitle="Administra las imágenes del portal público. Portada y capturas rotan como carrusel; cada archivo se convierte a WebP optimizado y se publica sin redesplegar."
        onRefresh={isAdmin ? loadAll : undefined}
        isRefreshing={isLoading}
        badges={
          isAdmin && !isLoading && !collectionsError && !slotsError ? (
            <span className="text-sm text-gray-600">
              {personalizadas} {personalizadas === 1 ? 'imagen personalizada' : 'imágenes personalizadas'}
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

      {isAdmin ? (
        <>
          <p className="text-sm text-gray-600">
            El portal público guarda el listado en caché hasta 30 segundos: un cambio puede tardar ese tiempo en verse.
          </p>
          <TabView activeIndex={activeTab} onTabChange={(e) => setActiveTab(e.index)}>
            <TabPanel header="Portada">{activeTab === 0 ? collectionPanel('hero') : null}</TabPanel>
            <TabPanel header="Capturas de escritorio">{activeTab === 1 ? collectionPanel('capturas-escritorio') : null}</TabPanel>
            <TabPanel header="Capturas móvil">{activeTab === 2 ? collectionPanel('capturas-movil') : null}</TabPanel>
            <TabPanel header="Identidad">
              {activeTab === IDENTITY_TAB_INDEX ? (
                slotsLoading ? (
                  <GridSkeleton label="Cargando imágenes" />
                ) : slotsError ? (
                  <LoadError message={slotsError} onRetry={() => void loadSlots()} />
                ) : (
                  <div className="flex flex-col gap-4">
                    <p className="text-sm text-gray-600">
                      Patrón andino y logotipo son imágenes únicas: se reemplazan o se restauran a la original.
                    </p>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {slots.map((slot) => (
                        <LandingMediaCard
                          key={slot.id}
                          slot={slot}
                          busy={restoringId === slot.id}
                          onReplace={setEditingSlot}
                          onRestore={restoreSlot}
                        />
                      ))}
                    </div>
                  </div>
                )
              ) : null}
            </TabPanel>
          </TabView>
        </>
      ) : null}

      <LandingMediaItemDialog state={dialog} onHide={() => setDialog(null)} onSubmit={submitDialog} />
      <ReplaceImageDialog slot={editingSlot} onHide={() => setEditingSlot(null)} onReplaced={onSlotReplaced} />
    </PageShell>
  );
}
