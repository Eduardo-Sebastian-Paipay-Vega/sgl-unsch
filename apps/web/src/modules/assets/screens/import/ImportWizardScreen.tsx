'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-011 · `/activos/importar` · Carga masiva atómica prevalidada (wizard de 3 pasos)
 * RF-041 (CU-ACT-41) · roles ADMIN / RESPONSABLE_LAB (`puedeEditar`).
 *
 * Orquesta CMP-001 WizardStepperHeader, CMP-002 TemplateAndUploadStep, CMP-003
 * HashAndValidationProgress, CMP-004 PrevalidationResultGrid, CMP-005
 * AtomicConfirmAndQrResult y CMP-006 ImportStatesFeedback:
 *  - 413 → "supera 15 MB" inline + Toast · 422 LOTE_EXPIRADO (antes 410) → Message con "Volver al Paso 1" ·
 *    422 → grilla de errores con la confirmación bloqueada (todo-o-nada, RN-ACT-56) ·
 *    red/5xx → Toast sticky con traceId (los datos del wizard se conservan).
 *  - Unsaved Changes Guard (beforeunload + confirmDialog) con archivo cargado o lote
 *    PREVALIDADO sin confirmar.
 * Datos solo vía `assetsAdapter`.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Toast } from 'primereact/toast';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { LoadingSkeleton } from '@/shared/components/loading-skeleton';
import { createIdempotencyKey, isAdapterError } from '../../adapters/adapter-core';
import {
  assetsAdapter,
  type ConfirmacionLoteDTO,
  type LaboratorioDTO,
  type PrevalidacionLoteDTO
} from '../../adapters/assets.adapter';
import { puedeEditar } from '../../lib/asset-state';
import { useCountdown, useUnsavedChangesGuard } from '../../lib/hooks';
import { downloadBlob, sha256File } from '../../lib/files';
import { WizardStepperHeader } from './WizardStepperHeader';
import { TemplateAndUploadStep } from './TemplateAndUploadStep';
import { LoteVigencia, OperationProgress } from './HashAndValidationProgress';
import { PrevalidationResultGrid } from './PrevalidationResultGrid';
import { AtomicConfirmPanel, ImportResult } from './AtomicConfirmAndQrResult';
import { erroresACsv, validarArchivoImportacion, type ImportErrorInfo } from './import.utils';

type Step = 0 | 1 | 2;
type SessionState = { kind: 'loading' } | { kind: 'ready'; rol: string } | { kind: 'error'; info: ImportErrorInfo };

function toInfo(err: unknown, fallback: string): ImportErrorInfo {
  if (isAdapterError(err)) return { status: err.status, message: err.message, traceId: err.traceId, code: String(err.code) };
  return { status: 0, message: err instanceof Error ? err.message : fallback };
}

const isAbort = (err: unknown) => err instanceof DOMException && err.name === 'AbortError';

export function ImportWizardScreen() {
  const router = useRouter();
  const toast = useRef<Toast>(null);
  const labInputRef = useRef<HTMLInputElement>(null);

  const [session, setSession] = useState<SessionState>({ kind: 'loading' });
  const [sessionReload, setSessionReload] = useState(0);
  const [labs, setLabs] = useState<LaboratorioDTO[] | null>(null);
  const [labsError, setLabsError] = useState<ImportErrorInfo | null>(null);
  const [labsReload, setLabsReload] = useState(0);

  const [step, setStep] = useState<Step>(0);
  const [labId, setLabId] = useState<string | null>(null);
  const [labTouched, setLabTouched] = useState(false);
  const [downloading, setDownloading] = useState<'xlsx' | 'csv' | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [hashing, setHashing] = useState(false);
  const [hashProgress, setHashProgress] = useState(0);
  const [hash, setHash] = useState<string | null>(null);

  const [prevalidating, setPrevalidating] = useState(false);
  const [prevalProgress, setPrevalProgress] = useState(0);
  const [prevalError, setPrevalError] = useState<ImportErrorInfo | null>(null);
  const [lote, setLote] = useState<PrevalidacionLoteDTO | null>(null);

  const [confirming, setConfirming] = useState(false);
  const [confirmProgress, setConfirmProgress] = useState(0);
  const [confirmError, setConfirmError] = useState<ImportErrorInfo | null>(null);
  const [expired410, setExpired410] = useState(false);
  const [resultado, setResultado] = useState<ConfirmacionLoteDTO | null>(null);

  const hashAbortRef = useRef<AbortController | null>(null);
  const opAbortRef = useRef<AbortController | null>(null);
  const idemRef = useRef<{ hash: string; key: string } | null>(null);

  /* ------------------------------ Carga inicial ------------------------------ */
  useEffect(() => {
    const controller = new AbortController();
    setSession({ kind: 'loading' });
    assetsAdapter
      .obtenerSesion({ signal: controller.signal })
      .then((s) => !controller.signal.aborted && setSession({ kind: 'ready', rol: s.rol }))
      .catch((err: unknown) => {
        if (!controller.signal.aborted && !isAbort(err)) setSession({ kind: 'error', info: toInfo(err, 'No se pudo obtener la sesión.') });
      });
    return () => controller.abort();
  }, [sessionReload]);

  const autorizado = session.kind === 'ready' && puedeEditar(session.rol);

  useEffect(() => {
    if (!autorizado) return;
    const controller = new AbortController();
    setLabs(null);
    setLabsError(null);
    assetsAdapter
      .listarLaboratorios({ signal: controller.signal })
      .then((ls) => !controller.signal.aborted && setLabs(ls))
      .catch((err: unknown) => {
        if (!controller.signal.aborted && !isAbort(err)) setLabsError(toInfo(err, 'No se pudo cargar la lista de laboratorios.'));
      });
    return () => controller.abort();
  }, [autorizado, labsReload]);

  useEffect(
    () => () => {
      hashAbortRef.current?.abort();
      opAbortRef.current?.abort();
    },
    []
  );

  /* ------------------------------ Derivados ------------------------------ */
  const secondsLeft = useCountdown(lote && !resultado ? Date.parse(lote.expira_en) : null);
  const expired = !!lote && !resultado && (expired410 || secondsLeft === 0);
  const labNombre = useMemo(() => labs?.find((l) => l.id === labId)?.nombre_lab ?? '—', [labId, labs]);
  const labError = labTouched && !labId ? 'Selecciona el laboratorio destino del lote.' : undefined;
  const isDirty = (file !== null || lote !== null) && !resultado;
  useUnsavedChangesGuard(isDirty);

  const showErrorToast = useCallback((summary: string, info: ImportErrorInfo) => {
    toast.current?.show({
      severity: 'error',
      summary,
      detail: `${info.status === 0 ? 'Sin conexión' : `Error ${info.status}`}: ${info.message}${info.traceId ? ` · traceId: ${info.traceId}` : ''}`,
      sticky: true
    });
  }, []);

  /* ------------------------------ Navegación protegida ------------------------------ */
  const navigateGuarded = useCallback(
    (href: string) => {
      if (!isDirty) {
        router.push(href);
        return;
      }
      confirmDialog({
        header: '¿Salir de la importación?',
        message: lote
          ? 'Tienes un lote PREVALIDADO sin confirmar. Si sales, se descartará y deberás prevalidarlo de nuevo.'
          : 'Tienes un archivo cargado. Si sales, se perderá la selección.',
        icon: primeIcon('pi pi-exclamation-triangle'),
        acceptLabel: 'Salir y descartar',
        rejectLabel: 'Seguir importando',
        acceptClassName: 'p-button-danger',
        defaultFocus: 'reject',
        accept: () => router.push(href)
      });
    },
    [isDirty, lote, router]
  );

  /* ------------------------------ Paso 1 ------------------------------ */
  const onDownloadTemplate = async (formato: 'xlsx' | 'csv') => {
    if (downloading) return;
    setDownloading(formato);
    try {
      const blob = await assetsAdapter.descargarPlantilla(formato);
      downloadBlob(blob, `plantilla-importacion-activos.${formato}`);
    } catch (err) {
      showErrorToast('No se pudo descargar la plantilla', toInfo(err, 'Error al descargar.'));
    } finally {
      setDownloading(null);
    }
  };

  const clearFile = useCallback(() => {
    hashAbortRef.current?.abort();
    setFile(null);
    setHash(null);
    setHashing(false);
    setHashProgress(0);
    setFileError(null);
    setPrevalError(null);
  }, []);

  const onFileSelected = async (selected: File) => {
    const invalid = validarArchivoImportacion(selected);
    if (invalid) {
      setFileError(invalid);
      toast.current?.show({ severity: 'error', summary: 'Archivo rechazado', detail: invalid, life: 6000 });
      return;
    }
    hashAbortRef.current?.abort();
    const controller = new AbortController();
    hashAbortRef.current = controller;
    setFile(selected);
    setFileError(null);
    setPrevalError(null);
    setHash(null);
    setHashing(true);
    setHashProgress(0);
    try {
      const h = await sha256File(selected, setHashProgress, controller.signal);
      if (!controller.signal.aborted) setHash(h);
    } catch (err) {
      if (controller.signal.aborted || isAbort(err)) return;
      setFile(null);
      setFileError('No se pudo leer el archivo para calcular su huella SHA-256. Vuelve a seleccionarlo.');
    } finally {
      if (!controller.signal.aborted) setHashing(false);
    }
  };

  const copyHash = async (value: string | null) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.current?.show({ severity: 'info', summary: 'Huella copiada', detail: 'SHA-256 copiado al portapapeles.', life: 3000 });
    } catch {
      toast.current?.show({ severity: 'warn', summary: 'No se pudo copiar', detail: 'Selecciona y copia la huella manualmente.', life: 5000 });
    }
  };

  const prevalidar = async () => {
    if (prevalidating) return;
    if (!labId) {
      setLabTouched(true);
      labInputRef.current?.focus();
      return;
    }
    if (!file || !hash || hashing) return;
    const controller = new AbortController();
    opAbortRef.current = controller;
    setPrevalidating(true);
    setPrevalProgress(0);
    setPrevalError(null);
    try {
      const res = await assetsAdapter.prevalidarLote(
        { archivo: file, laboratorio_id: labId, hash_sha256: hash },
        { signal: controller.signal, onProgress: setPrevalProgress }
      );
      if (controller.signal.aborted) return;
      setLote(res);
      setExpired410(false);
      setConfirmError(null);
      idemRef.current = null; // lote nuevo → nueva Idempotency-Key al confirmar
      setStep(1);
    } catch (err) {
      if (controller.signal.aborted || isAbort(err)) return;
      const info = toInfo(err, 'No se pudo prevalidar el archivo.');
      if (info.status === 413) {
        const msg = 'El archivo supera el máximo de 15 MB (Error 413). Divide el lote en archivos más pequeños.';
        setFileError(msg);
        showErrorToast('Archivo demasiado grande', info);
      } else {
        setPrevalError(info);
        if (info.status === 0 || info.status >= 500) showErrorToast('No se pudo prevalidar el lote', info);
      }
    } finally {
      if (!controller.signal.aborted) setPrevalidating(false);
    }
  };

  /* ------------------------------ Pasos 2 y 3 ------------------------------ */
  const volverPaso1 = useCallback(
    (opts: { confirm: boolean }) => {
      const go = () => {
        setLote(null);
        setExpired410(false);
        setConfirmError(null);
        setPrevalError(null);
        idemRef.current = null;
        setStep(0);
      };
      if (!opts.confirm) {
        go();
        return;
      }
      confirmDialog({
        header: '¿Volver al Paso 1?',
        message: 'Se descartará el lote prevalidado y deberás prevalidar el archivo de nuevo.',
        icon: primeIcon('pi pi-exclamation-triangle'),
        acceptLabel: 'Descartar lote y volver',
        rejectLabel: 'Quedarme aquí',
        acceptClassName: 'p-button-danger',
        defaultFocus: 'reject',
        accept: go
      });
    },
    []
  );

  const loteValidoVigente = !!lote && lote.errores.length === 0 && !expired;

  const downloadErrors = () => {
    if (!lote) return;
    downloadBlob(erroresACsv(lote.errores, lote.filas), `errores-importacion-${lote.hash_lote.slice(0, 8)}.csv`);
  };

  const confirmar = async () => {
    if (confirming || !lote || lote.errores.length > 0 || expired) return;
    if (!idemRef.current || idemRef.current.hash !== lote.hash_lote) {
      idemRef.current = { hash: lote.hash_lote, key: createIdempotencyKey() };
    }
    const controller = new AbortController();
    opAbortRef.current = controller;
    setConfirming(true);
    setConfirmProgress(0);
    setConfirmError(null);
    try {
      const res = await assetsAdapter.confirmarLote(lote.hash_lote, {
        idempotencyKey: idemRef.current.key,
        signal: controller.signal,
        onProgress: setConfirmProgress
      });
      if (controller.signal.aborted) return;
      setResultado(res);
      idemRef.current = null;
      toast.current?.show({
        severity: 'success',
        summary: 'Importación completada',
        detail: `${res.activos_creados} activos registrados en ${labNombre}.`,
        life: 4500
      });
    } catch (err) {
      if (controller.signal.aborted || isAbort(err)) return;
      const info = toInfo(err, 'No se pudo confirmar la importación.');
      // RF-041 EX-02: 422 LOTE_EXPIRADO (se acepta 410 de versiones anteriores de la API).
      if (info.code === 'LOTE_EXPIRADO' || info.status === 410) {
        setExpired410(true);
        showErrorToast('El lote expiró', info);
        return;
      }
      setConfirmError(info);
      // Red / 5xx: se conserva la misma Idempotency-Key para reintentar sin duplicar.
      showErrorToast('No se confirmó la importación', info);
    } finally {
      if (!controller.signal.aborted) setConfirming(false);
    }
  };

  const reiniciar = () => {
    setResultado(null);
    setLote(null);
    clearFile();
    setLabTouched(false);
    setExpired410(false);
    setConfirmError(null);
    idemRef.current = null;
    setStep(0);
  };

  const onDownloadPdf = () => {
    if (!resultado) return;
    toast.current?.show({
      severity: 'info',
      summary: 'Etiquetas QR en PDF',
      detail: `El PDF consolidado lo genera y sirve el backend en ${resultado.pdf_qr_url}. En modo de demostración no hay archivo disponible.`,
      life: 7000
    });
  };

  /* ------------------------------ Render ------------------------------ */
  if (session.kind === 'loading') {
    return <LoadingSkeleton variant="form" rows={5} />;
  }

  if (session.kind === 'error') {
    return (
      <Message
        severity="error"
        className="w-full justify-start"
        content={
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <span>
              {session.info.status === 0 ? 'Sin conexión' : `Error ${session.info.status}`}: {session.info.message}
              {session.info.traceId && <span className="ml-1 font-mono text-xs">(traceId: {session.info.traceId})</span>}
            </span>
            <Button type="button" label="Reintentar" icon={primeIcon('pi pi-refresh')} outlined severity="danger" onClick={() => setSessionReload((n) => n + 1)} className="min-h-11" />
          </div>
        }
      />
    );
  }

  if (!autorizado) {
    return (
      <Message
        severity="error"
        className="w-full justify-start"
        content={
          <div className="flex w-full flex-col gap-4" role="alert">
            <div className="flex items-start gap-2">
              <PrimeIcon name="pi-lock" className="w-4 h-4 mt-1" />
              <p>
                <strong>Error 403 · Acceso restringido.</strong> La importación masiva solo está disponible para los roles
                Administrador y Responsable de laboratorio.
              </p>
            </div>
            <div>
              <Link href="/activos" className="inline-flex min-h-11 items-center gap-2 font-semibold text-link underline hover:text-link-hover">
                <PrimeIcon name="pi-arrow-left" className="w-4 h-4" />
                Volver al inventario
              </Link>
            </div>
          </div>
        }
      />
    );
  }

  const activeIndex = resultado ? 2 : step;

  return (
    <div className="flex flex-col gap-6">
      <Toast ref={toast} />
      <ConfirmDialog breakpoints={{ '640px': '92vw' }} />

      <WizardStepperHeader activeIndex={activeIndex} onNavigate={navigateGuarded} />

      {/* Vigencia del lote (Pasos 2 y 3) */}
      {lote && !resultado && step > 0 && (
        <LoteVigencia secondsLeft={secondsLeft} expired={expired} onRestart={() => volverPaso1({ confirm: false })} />
      )}

      {/* ------------------------------ Paso 1 ------------------------------ */}
      {step === 0 && (
        <>
          <TemplateAndUploadStep
            labs={labs}
            labsError={labsError}
            onRetryLabs={() => setLabsReload((n) => n + 1)}
            labId={labId}
            labError={labError}
            onLabChange={(id) => {
              setLabId(id);
              setLabTouched(true);
            }}
            onLabBlur={() => setLabTouched(true)}
            labInputRef={labInputRef}
            downloading={downloading}
            onDownloadTemplate={onDownloadTemplate}
            file={file}
            fileError={fileError}
            onFileSelected={onFileSelected}
            onClearFile={clearFile}
            hashing={hashing}
            hashProgress={hashProgress}
            hash={hash}
            onCopyHash={() => copyHash(hash)}
            disabled={prevalidating}
          />

          {prevalidating && <OperationProgress id="preval-progress" label="Subiendo y prevalidando el lote…" value={prevalProgress} />}

          {prevalError && (
            <Message
              severity="error"
              className="w-full justify-start"
              text={`${prevalError.status === 0 ? 'Sin conexión' : `Error ${prevalError.status}`}: ${prevalError.message}${
                prevalError.traceId ? ` (traceId: ${prevalError.traceId})` : ''
              } Revisa el archivo y vuelve a pulsar «Prevalidar archivo».`}
            />
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-start">
            <Button
              type="button"
              label="Prevalidar archivo"
              icon={primeIcon('pi pi-check-square')}
              loading={prevalidating}
              disabled={prevalidating || hashing || !file || !hash}
              onClick={prevalidar}
              className="min-h-11 w-full sm:w-auto"
            />
            <Button
              type="button"
              label="Cancelar"
              severity="secondary"
              outlined
              disabled={prevalidating}
              onClick={() => navigateGuarded('/activos')}
              className="min-h-11 w-full sm:w-auto"
            />
          </div>
        </>
      )}

      {/* ------------------------------ Paso 2 ------------------------------ */}
      {step === 1 && lote && (
        <>
          <PrevalidationResultGrid key={lote.hash_lote + lote.expira_en} lote={lote} onDownloadErrors={downloadErrors} />
          {lote.errores.length > 0 && (
            <Message
              severity="error"
              className="w-full justify-start"
              text="El lote tiene errores y no puede confirmarse: la importación es todo-o-nada (RN-ACT-56). Corrige las filas marcadas en el archivo y vuelve a cargarlo."
            />
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-start">
            {lote.errores.length === 0 ? (
              <Button
                type="button"
                label="Continuar a la confirmación"
                icon={primeIcon('pi pi-arrow-right')}
                iconPos="right"
                disabled={expired}
                onClick={() => setStep(2)}
                className="min-h-11 w-full sm:w-auto"
              />
            ) : (
              <Button
                type="button"
                label="Volver al Paso 1 para corregir"
                icon={primeIcon('pi pi-arrow-left')}
                onClick={() => volverPaso1({ confirm: false })}
                className="min-h-11 w-full sm:w-auto"
              />
            )}
            {lote.errores.length === 0 && (
              <Button
                type="button"
                label="Volver al Paso 1"
                severity="secondary"
                outlined
                onClick={() => volverPaso1({ confirm: loteValidoVigente })}
                className="min-h-11 w-full sm:w-auto"
              />
            )}
          </div>
        </>
      )}

      {/* ------------------------------ Paso 3 ------------------------------ */}
      {step === 2 && lote && !resultado && (
        <>
          <AtomicConfirmPanel
            lote={lote}
            laboratorio={labNombre}
            confirming={confirming}
            progress={confirmProgress}
            disabled={lote.errores.length > 0 || expired}
            disabledReason={
              expired
                ? 'El lote expiró: vuelve al Paso 1 para prevalidarlo de nuevo.'
                : lote.errores.length > 0
                  ? 'El lote contiene errores: la confirmación está bloqueada (todo-o-nada).'
                  : undefined
            }
            onConfirm={confirmar}
          />
          {confirmError && (
            <Message
              severity="error"
              className="w-full justify-start"
              content={
                <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    {confirmError.status === 0 ? 'Sin conexión' : `Error ${confirmError.status}`}: {confirmError.message}
                    {confirmError.traceId && <span className="ml-1 font-mono text-xs">(traceId: {confirmError.traceId})</span>}
                    {(confirmError.status === 0 || confirmError.status >= 500) && ' Puedes reintentar: la operación es idempotente.'}
                  </span>
                  {confirmError.status === 422 && confirmError.code !== 'LOTE_EXPIRADO' && (
                    <Button type="button" label="Ver errores del lote" icon={primeIcon('pi pi-table')} size="small" outlined severity="danger" onClick={() => setStep(1)} className="min-h-11 shrink-0" />
                  )}
                </div>
              }
            />
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-start">
            <Button
              type="button"
              label="Volver a la prevalidación"
              icon={primeIcon('pi pi-arrow-left')}
              severity="secondary"
              outlined
              disabled={confirming}
              onClick={() => setStep(1)}
              className="min-h-11 w-full sm:w-auto"
            />
          </div>
        </>
      )}

      {resultado && (
        <ImportResult resultado={resultado} laboratorio={labNombre} onDownloadPdf={onDownloadPdf} onImportAnother={reiniciar} />
      )}
    </div>
  );
}
