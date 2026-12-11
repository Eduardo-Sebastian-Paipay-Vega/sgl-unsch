'use client';

/**
 * SCR-037 `/inventario-movil` — Terminal kiosco offline-first (RF-065 · CU-INV-65 · R2).
 * Roles: TECNICO, RESPONSABLE_LAB. No permite alta ni baja patrimonial (SCR-008 / SCR-013).
 *
 * CMP-001 TerminalTopBar · CMP-002 QrBarcodeScannerViewport · CMP-003 ScanProgressCounter
 * · CMP-004 RecentScansList · CMP-005 OfflineSyncActionDock · CMP-006 estados y feedback
 * (Skeleton, Message de IndexedDB no disponible, Toast sticky con correlationId + Reintentar,
 * aria-live, vibración y pitido).
 *
 * Persistencia local: `offlineDb` (IndexedDB). Red: `mobileInventoryAdapter` (única pieza
 * que habla con el servidor). La cola solo se marca `sincronizado=true` tras respuesta OK
 * de cada lote; un fallo conserva el 100 % de lo no confirmado.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { Button } from 'primereact/button';
import { DatabaseZap, RotateCcw, ShieldX, Wifi } from 'lucide-react';
import { createIdempotencyKey, describeError } from '../adapters/adapter-core';
import { mobileInventoryAdapter, SYNC_BATCH_SIZE } from '../adapters/mobile-inventory.adapter';
import type { EstadoLecturaLocal, LaboratorioTerminalDTO, ScanQueueRecord } from '../adapters/mobile-inventory.types';
import { isOfflineDbSupported, offlineDb, type JornadaMeta, type LabCounters, type PackMeta } from '../adapters/offline-db';
import { ErrorPanel, ReleaseNote, showErrorToast, showSuccessToast } from '../ops-shared/components';
import { useAsyncQuery, useOpsSession } from '../ops-shared/hooks';
import { TerminalTopBar } from './TerminalTopBar';
import { QrBarcodeScannerViewport } from './QrBarcodeScannerViewport';
import { ScanProgressCounter } from './ScanProgressCounter';
import { RecentScansList } from './RecentScansList';
import { OfflineSyncActionDock } from './OfflineSyncActionDock';
import { normalizeScan, useOnlineStatus, useScanFeedback } from './terminal-feedback';

const RECENT_LIMIT = 5;
const LAB_STORAGE_KEY = 'sgl_terminal_sala';

type LocalState =
  | { status: 'loading' }
  | { status: 'error'; error: unknown }
  | { status: 'ready'; pack: PackMeta | null; jornada: JornadaMeta | null; counters: LabCounters; recent: ScanQueueRecord[] };

function TerminalSkeleton() {
  return (
    <div role="status" aria-label="Cargando terminal" className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4">
      <span className="sr-only">Cargando terminal de inventario…</span>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Skeleton height="22rem" className="!bg-gray-800" />
        <Skeleton height="22rem" className="!bg-gray-800" />
      </div>
      <Skeleton height="14rem" className="!bg-gray-800" />
    </div>
  );
}

export function MobileInventoryScreen() {
  const toast = useRef<Toast>(null);
  const session = useOpsSession('TECNICO');
  const canOperate = session?.rol === 'TECNICO' || session?.rol === 'RESPONSABLE_LAB';
  const online = useOnlineStatus();
  const feedback = useScanFeedback();

  const [dbSupported, setDbSupported] = useState<boolean | null>(null);
  useEffect(() => setDbSupported(isOfflineDbSupported()), []);

  const labs = useAsyncQuery((s) => mobileInventoryAdapter.listarLaboratorios(s), [], { enabled: canOperate && online });
  const [labId, setLabId] = useState<string | null>(null);
  const [local, setLocal] = useState<LocalState>({ status: 'loading' });
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [politeMsg, setPoliteMsg] = useState('');
  const [alertMsg, setAlertMsg] = useState<{ severity: 'warn' | 'error'; text: string } | null>(null);
  const [reconnectPrompt, setReconnectPrompt] = useState(false);

  // Sala por defecto: la última usada en este dispositivo (permite abrir la terminal sin red)
  // o la primera disponible. Solo se recuerda id/código/nombre de la sala (sin datos de sesión).
  const [rememberedLab, setRememberedLab] = useState<LaboratorioTerminalDTO | null>(null);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LAB_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as LaboratorioTerminalDTO) : null;
      if (parsed?.id) {
        setRememberedLab(parsed);
        setLabId((current) => current ?? parsed.id);
      }
    } catch {
      /* preferencia no crítica */
    }
  }, []);
  const rememberLab = useCallback((lab: LaboratorioTerminalDTO) => {
    setRememberedLab(lab);
    try {
      window.localStorage.setItem(LAB_STORAGE_KEY, JSON.stringify(lab));
    } catch {
      /* preferencia no crítica */
    }
  }, []);
  useEffect(() => {
    if (labId || !labs.data?.length) return;
    setLabId(labs.data[0].id);
    rememberLab(labs.data[0]);
  }, [labs.data, labId, rememberLab]);

  const refreshLocal = useCallback(async (lab: string, showLoading = false) => {
    if (showLoading) setLocal({ status: 'loading' });
    try {
      const pack = await offlineDb.getPackMeta(lab);
      const jornada = pack ? await offlineDb.getOrCreateJornada(lab) : null;
      const counters = jornada
        ? await offlineDb.counters(lab, jornada.jornada_id)
        : { total: 0, verificados: 0, pendientes: (await offlineDb.listPending(lab)).length, lecturas: 0 };
      const recent = await offlineDb.listRecentScans(lab, RECENT_LIMIT);
      setLocal({ status: 'ready', pack, jornada, counters, recent });
    } catch (error) {
      setLocal({ status: 'error', error });
    }
  }, []);

  useEffect(() => {
    if (labId && dbSupported) {
      void refreshLocal(labId, true);
    }
  }, [labId, dbSupported, refreshLocal]);

  const ready = local.status === 'ready' ? local : null;
  const pendientes = ready?.counters.pendientes ?? 0;

  /* ---------------- Descarga de base local ---------------- */
  const handleDownload = async () => {
    if (!labId || !online) return;
    setIsDownloading(true);
    try {
      const pack = await mobileInventoryAdapter.descargarPaqueteOffline(labId);
      const meta = await offlineDb.replacePack(labId, pack.activos, pack.indice_otras_salas, pack.generado_en);
      await refreshLocal(labId);
      showSuccessToast(toast, 'Base local descargada', `${meta.total_activos} bienes de la sala disponibles sin conexión.`);
      setPoliteMsg(`Base local descargada: ${meta.total_activos} bienes.`);
    } catch (error) {
      showErrorToast(toast, error, 'No se descargó la base local');
    } finally {
      setIsDownloading(false);
    }
  };

  /* ---------------- Lectura (offline) ---------------- */
  const handleCode = useCallback(
    async (raw: string) => {
      if (!labId || !ready?.pack || !ready.jornada) return;
      const code = normalizeScan(raw);
      if (!code) return;
      try {
        const asset = await offlineDb.findAsset(code);
        const estado: EstadoLecturaLocal = !asset ? 'NO_RECONOCIDO' : asset.laboratorio_id === labId ? 'VERIFICADO' : 'OTRA_SALA';
        const canonical = asset?.codigo_institucional ?? code.toUpperCase();
        const result = await offlineDb.addScan({
          codigo_escaneado: canonical,
          laboratorio_id: labId,
          jornada_id: ready.jornada.jornada_id,
          estado_local: estado,
          asset
        });
        if (result.status === 'duplicate') {
          feedback('duplicate');
          setAlertMsg(null);
          setPoliteMsg(`${canonical}: Ya escaneado en esta jornada. No se duplicó.`);
          toast.current?.show({ severity: 'info', summary: 'Ya escaneado', detail: `${canonical} ya está en la ronda.`, life: 4000 });
        } else if (estado === 'VERIFICADO') {
          feedback('ok');
          setAlertMsg(null);
          setPoliteMsg(`${canonical} verificado. ${asset?.marca ?? ''} ${asset?.modelo ?? ''}`.trim());
        } else if (estado === 'OTRA_SALA') {
          feedback('error');
          setAlertMsg({ severity: 'warn', text: `${canonical} pertenece a otra sala (${asset?.codigo_sala ?? 'desconocida'}). Quedó registrado para conciliación.` });
        } else {
          feedback('error');
          setAlertMsg({ severity: 'error', text: `Código no reconocido: ${canonical}. No existe en la base local; quedó registrado para revisión.` });
        }
        await refreshLocal(labId);
      } catch (error) {
        feedback('error');
        showErrorToast(toast, error, 'No se pudo guardar la lectura en el dispositivo');
      }
    },
    [labId, ready, feedback, refreshLocal]
  );

  /* ---------------- Sincronización por lotes ---------------- */
  const syncRef = useRef<() => Promise<void>>(async () => undefined);
  const handleSync = useCallback(async () => {
    if (!labId || !online || isSyncing) return;
    setReconnectPrompt(false);
    setIsSyncing(true);
    setSyncProgress(0);
    let enviadas = 0;
    let duplicadas = 0;
    try {
      const pending = await offlineDb.listPending(labId);
      if (pending.length === 0) return;
      const byJornada = new Map<string, ScanQueueRecord[]>();
      for (const p of pending) byJornada.set(p.jornada_id, [...(byJornada.get(p.jornada_id) ?? []), p]);
      for (const [jornadaId, items] of byJornada) {
        for (let i = 0; i < items.length; i += SYNC_BATCH_SIZE) {
          const batch = items.slice(i, i + SYNC_BATCH_SIZE);
          const res = await mobileInventoryAdapter.sincronizarLote(
            {
              laboratorio_id: labId,
              jornada_id: jornadaId,
              lecturas: batch.map((b) => ({
                idempotency_key: b.idempotency_key,
                codigo_escaneado: b.codigo_escaneado,
                laboratorio_id: b.laboratorio_id,
                jornada_id: b.jornada_id,
                timestamp: b.timestamp,
                estado_local: b.estado_local
              }))
            },
            createIdempotencyKey()
          );
          // Solo tras respuesta correcta del lote se marcan como sincronizadas.
          await offlineDb.markSynced(res.aceptadas);
          enviadas += res.aceptadas.length;
          duplicadas += res.duplicadas.length;
          setSyncProgress(Math.round((enviadas / pending.length) * 100));
          await refreshLocal(labId);
        }
      }
      showSuccessToast(
        toast,
        'Lote sincronizado',
        `${enviadas} lecturas consolidadas${duplicadas ? ` (${duplicadas} ya estaban en el servidor)` : ''}.`
      );
      setPoliteMsg(`Sincronización completa: ${enviadas} lecturas.`);
    } catch (error) {
      const info = describeError(error);
      toast.current?.show({
        severity: 'error',
        summary: 'Sincronización incompleta',
        sticky: true,
        detail: (
          <div className="flex flex-col gap-2 text-sm">
            <p>
              {info.summary}: {info.detail}
            </p>
            <p>{enviadas > 0 ? `${enviadas} lecturas se confirmaron; ` : ''}el resto sigue guardado en el dispositivo.</p>
            {info.traceId ? (
              <p className="text-xs tabular-nums">
                correlationId: <code>{info.traceId}</code>
              </p>
            ) : null}
            <Button
              type="button"
              label="Reintentar"
              size="small"
              outlined
              severity="danger"
              icon={<RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                toast.current?.clear();
                void syncRef.current();
              }}
              className="min-h-[44px] self-start"
            />
          </div>
        )
      });
      setAlertMsg({ severity: 'error', text: `La sincronización falló (${info.detail}). Ninguna lectura no confirmada se perdió.` });
      await refreshLocal(labId);
    } finally {
      setIsSyncing(false);
    }
  }, [labId, online, isSyncing, refreshLocal]);
  syncRef.current = handleSync;

  // Al recuperar la conexión con pendientes: propone sincronizar.
  const prevOnline = useRef(online);
  useEffect(() => {
    if (!prevOnline.current && online && pendientes > 0) setReconnectPrompt(true);
    if (!online) setReconnectPrompt(false);
    prevOnline.current = online;
  }, [online, pendientes]);

  /* ---------------- Render ---------------- */
  if (!session || dbSupported === null) return <TerminalSkeleton />;

  if (!canOperate) {
    return (
      <main className="mx-auto max-w-3xl p-4">
        <Message
          severity="error"
          className="w-full justify-start"
          content={
            <div role="alert" className="flex items-start gap-3">
              <ShieldX className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Acceso restringido</p>
                <p className="text-sm">La terminal de inventario móvil es para TECNICO y RESPONSABLE_LAB. Su rol actual es {session.rol}.</p>
              </div>
            </div>
          }
        />
      </main>
    );
  }

  if (!dbSupported) {
    return (
      <main className="mx-auto max-w-3xl p-4">
        <Message
          severity="error"
          className="w-full justify-start"
          content={
            <div role="alert" className="flex items-start gap-3">
              <DatabaseZap className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Almacenamiento local no disponible</p>
                <p className="text-sm">
                  Este navegador no permite IndexedDB (modo privado o navegador antiguo). La terminal offline no puede guardar lecturas sin él.
                  Abra la terminal en Chrome, Edge, Firefox o Safari actualizados.
                </p>
              </div>
            </div>
          }
        />
      </main>
    );
  }

  const labsList = labs.data ?? (rememberedLab ? [rememberedLab] : []);
  // Sin salas en el ámbito nunca habrá `labId`: estado vacío en lugar de esqueleto infinito (T-06).
  const noLabs = labs.status === 'success' && labs.data?.length === 0;
  const scannerDisabled = !ready?.pack || !ready.jornada;

  return (
    <div className="flex min-h-dvh flex-col">
      <Toast ref={toast} position="top-center" className="max-w-[95vw]" />
      <div className="sr-only" role="status" aria-live="polite">
        {politeMsg}
      </div>

      <TerminalTopBar
        labs={labsList}
        labsLoading={labs.status === 'loading' && !labs.data && online}
        labId={labId}
        onLabChange={(id) => {
          setAlertMsg(null);
          setLabId(id);
          const lab = labsList.find((l) => l.id === id);
          if (lab) rememberLab(lab);
        }}
        online={online}
        lastDownload={ready?.pack?.descargado_en ?? null}
        isDownloading={isDownloading}
        onDownload={() => void handleDownload()}
        disabled={isSyncing}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 p-4 pb-44">
        <ReleaseNote release="R2">
          Terminal offline-first RF-065: verificación física sin red; no permite altas ni bajas patrimoniales.
        </ReleaseNote>

        {!online && !labs.data && !rememberedLab ? (
          <Message
            severity="warn"
            className="w-full justify-start"
            text="Sin conexión y sin salas cargadas en esta sesión. Conéctese una vez para elegir la sala y descargar su base local."
          />
        ) : null}
        {noLabs ? (
          <Message
            severity="info"
            className="w-full justify-start"
            content={
              <p className="text-base" role="status">
                <strong>Aún no hay salas disponibles en su ámbito.</strong> Registre un laboratorio en el módulo Laboratorios o solicite acceso a uno para iniciar la ronda.
              </p>
            }
          />
        ) : null}
        {labs.status === 'error' && !labs.data ? <ErrorPanel error={labs.error} onRetry={labs.reload} title="No se pudieron cargar las salas" /> : null}

        {reconnectPrompt && pendientes > 0 ? (
          <Message
            severity="info"
            className="w-full justify-start"
            content={
              <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between" role="status">
                <p className="flex items-center gap-2 text-sm">
                  <Wifi className="h-4 w-4" aria-hidden="true" />
                  Conexión recuperada: hay {pendientes} lecturas pendientes. ¿Desea sincronizarlas ahora?
                </p>
                <div className="flex gap-2">
                  <Button type="button" outlined label="Sincronizar ahora" onClick={() => void handleSync()} className="min-h-[48px]" />
                  <Button type="button" text label="Más tarde" onClick={() => setReconnectPrompt(false)} className="min-h-[48px]" />
                </div>
              </div>
            }
          />
        ) : null}

        <div role="alert" aria-live="assertive">
          {alertMsg ? <Message severity={alertMsg.severity} text={alertMsg.text} className="w-full justify-start text-base" /> : null}
        </div>

        {local.status === 'error' ? (
          <ErrorPanel error={local.error} onRetry={() => labId && void refreshLocal(labId, true)} title="No se pudo leer la base local del dispositivo" />
        ) : labId === null || local.status === 'loading' ? (
          labs.status === 'error' || noLabs || (!online && !labs.data) ? null : <TerminalSkeleton />
        ) : (
          <>
            {!local.pack ? (
              <Message
                severity="info"
                className="w-full justify-start"
                content={
                  <p className="text-base" role="status">
                    <strong>Descargue una base local para iniciar la ronda.</strong> Con conexión, use «Descargar base local»; luego podrá escanear sin red.
                  </p>
                }
              />
            ) : local.pack.total_activos === 0 ? (
              <Message severity="warn" text="La base local de esta sala no tiene bienes registrados. Las lecturas se marcarán como no reconocidas." className="w-full justify-start" />
            ) : null}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <QrBarcodeScannerViewport
                disabled={scannerDisabled}
                disabledReason="Descargue la base local de la sala para escanear"
                onCode={handleCode}
              />
              <ScanProgressCounter counters={local.counters} loading={false} />
            </div>
            <RecentScansList scans={local.recent} totalLecturas={local.counters.lecturas} />
          </>
        )}
      </main>

      <OfflineSyncActionDock
        pendientes={pendientes}
        online={online}
        isSyncing={isSyncing}
        progress={syncProgress}
        onSync={() => void handleSync()}
        blockedReason={local.status === 'error' ? 'La base local no está disponible.' : null}
      />
    </div>
  );
}
