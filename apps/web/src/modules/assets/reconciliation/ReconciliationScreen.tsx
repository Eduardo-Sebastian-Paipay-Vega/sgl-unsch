'use client';

/**
 * SCR-012 · Reconciliación Patrimonial Institucional (Directiva MEF).
 * Ruta `/activos/conciliacion` · RF-069 (MVP), RF-049 (R2) · CU-INV-69, CU-INV-49.
 *
 * Orquesta CMP-001..CMP-007. Datos solo vía `assetsOpsAdapter` (FRONTEND_FIRST_STUB).
 * Estados: Ideal · Loading (Skeleton) · Empty dual (sin conteo / sin discrepancias) ·
 * Error (ErrorPanel con Reintentar + correlationId y Toast sticky) · Partial/Overflow
 * (ellipsis + Tooltip, paginación de servidor). RBAC: solo ADMIN.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { Toast } from 'primereact/toast';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { FileDown, FileSpreadsheet, Stamp, Upload } from 'lucide-react';
import { assetsOpsAdapter } from '../adapters/assets-ops.adapter';
import type { ConciliacionDTO, DiscrepanciaDTO, FiltroDiscrepancia, FormatoExportacion } from '../adapters/assets-ops.types';
import { EmptyPanel, ErrorPanel, OpsPageHeader, showErrorToast, showSuccessToast } from '../ops-shared/components';
import { PageShell } from '@/shared/components/layout/PageShell';
import { useAsyncQuery, useOpsSession } from '../ops-shared/hooks';
import { PeriodAndScopeBar } from './PeriodAndScopeBar';
import { PatrimonialBalanceCards } from './PatrimonialBalanceCards';
import { DiscrepanciesDataTable } from './DiscrepanciesDataTable';
import { DiscrepancyDetailDialog } from './DiscrepancyDetailDialog';
import { PhysicalCountImportDialog } from './PhysicalCountImportDialog';
import { MefActSubscriptionDialog } from './MefActSubscriptionDialog';
import { ForbiddenNotice, ImmutableActNotice, ReconciliationSkeleton } from './ReconciliationFeedback';
import { downloadBlob } from './reconciliation-visual';

const EJERCICIO_INICIAL = 2026;
const ICON = 'mr-2 h-4 w-4';

export function ReconciliationScreen() {
  const session = useOpsSession();
  const isAdmin = session?.rol === 'ADMIN';
  const toast = useRef<Toast>(null);

  const [ejercicio, setEjercicio] = useState(EJERCICIO_INICIAL);
  const [laboratorioId, setLaboratorioId] = useState<string | null>(null);
  const [tipo, setTipo] = useState<FiltroDiscrepancia>('TODOS');
  const [paging, setPaging] = useState({ first: 0, rows: 10 });
  const [importOpen, setImportOpen] = useState(false);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [detail, setDetail] = useState<{ d: DiscrepanciaDTO; mode: 'regularizar' | 'ver' } | null>(null);
  const [lastOpenedId, setLastOpenedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState<FormatoExportacion | null>(null);
  const [recienSuscrita, setRecienSuscrita] = useState(false);

  const ambito = useMemo(() => ({ ejercicio_fiscal: ejercicio, laboratorio_id: laboratorioId }), [ejercicio, laboratorioId]);

  const labs = useAsyncQuery((s) => assetsOpsAdapter.listarLaboratorios(s), [], { enabled: isAdmin });
  const resumen = useAsyncQuery((s) => assetsOpsAdapter.obtenerConciliacion(ambito, s), [ambito], { enabled: isAdmin });
  const discrepancias = useAsyncQuery(
    (s) => assetsOpsAdapter.listarDiscrepancias({ ...ambito, tipo, first: paging.first, rows: paging.rows }, s),
    [ambito, tipo, paging.first, paging.rows],
    { enabled: isAdmin }
  );

  // Toast sticky ante errores de carga (además del ErrorPanel en línea).
  useEffect(() => {
    if (resumen.status === 'error') showErrorToast(toast, resumen.error, 'No se pudo cargar la conciliación');
  }, [resumen.status, resumen.error]);
  useEffect(() => {
    if (discrepancias.status === 'error' && resumen.status !== 'error') {
      showErrorToast(toast, discrepancias.error, 'No se pudieron cargar las discrepancias');
    }
  }, [discrepancias.status, discrepancias.error, resumen.status]);

  const reloadResumen = resumen.reload;
  const reloadDiscrepancias = discrepancias.reload;
  const reloadAll = useCallback(() => {
    reloadResumen();
    reloadDiscrepancias();
  }, [reloadResumen, reloadDiscrepancias]);

  // Mantiene la paginación sincronizada al cambiar de filtro.
  const changeAmbito = (next: { ejercicio?: number; laboratorioId?: string | null }) => {
    if (next.ejercicio !== undefined) setEjercicio(next.ejercicio);
    if (next.laboratorioId !== undefined) setLaboratorioId(next.laboratorioId);
    setPaging((p) => ({ ...p, first: 0 }));
    setRecienSuscrita(false);
  };

  const conc: ConciliacionDTO | undefined = resumen.data;
  const suscrita = conc?.estado === 'SUSCRITA';
  const tieneConteo = Boolean(conc?.tiene_conteo);
  const labSel = labs.data?.find((l) => l.id === laboratorioId);
  const ambitoLabel = labSel ? `${labSel.codigo_sala} · ${labSel.nombre_lab}` : 'Institucional (todos los laboratorios)';

  const exportar = async (formato: FormatoExportacion) => {
    setExporting(formato);
    try {
      const file = await assetsOpsAdapter.exportarActa(ambito, formato);
      downloadBlob(file.blob, file.nombre_archivo);
      showSuccessToast(
        toast,
        `Informe ${formato} generado`,
        formato === 'XLSX' ? `${file.nombre_archivo} (el stub entrega CSV compatible con Excel).` : file.nombre_archivo
      );
    } catch (error) {
      showErrorToast(toast, error, `No se pudo exportar el informe ${formato}`);
    } finally {
      setExporting(null);
    }
  };

  if (!session) {
    return (
      <PageShell>
        <ReconciliationSkeleton />
      </PageShell>
    );
  }

  const header = (
    <OpsPageHeader
      crumbs={[{ label: 'Activos', href: '/activos' }, { label: 'Conciliación MEF' }]}
      title="Reconciliación patrimonial institucional"
      subtitle="Cruce del inventario físico con el registro contable según la Directiva DGA-MEF."
      trace="SCR-012 · RF-069 · RF-049 (R2)"
      actions={
        isAdmin ? (
          <>
            <Button
              type="button"
              label="Importar conteo"
              icon={<Upload aria-hidden="true" className={ICON} />}
              severity="secondary"
              outlined
              onClick={() => setImportOpen(true)}
              disabled={!conc || suscrita}
              tooltip={suscrita ? 'El acta suscrita no admite nuevos conteos' : undefined}
              tooltipOptions={{ showOnDisabled: true, position: 'bottom' }}
            />
            <Button
              type="button"
              label="PDF"
              icon={<FileDown aria-hidden="true" className={ICON} />}
              severity="secondary"
              outlined
              aria-label="Exportar informe de conciliación en PDF"
              onClick={() => exportar('PDF')}
              loading={exporting === 'PDF'}
              disabled={!tieneConteo || exporting !== null}
            />
            <Button
              type="button"
              label="XLSX"
              icon={<FileSpreadsheet aria-hidden="true" className={ICON} />}
              severity="secondary"
              outlined
              aria-label="Exportar informe de conciliación en XLSX"
              onClick={() => exportar('XLSX')}
              loading={exporting === 'XLSX'}
              disabled={!tieneConteo || exporting !== null}
            />
            <Button
              type="button"
              label="Generar Acta MEF"
              icon={<Stamp aria-hidden="true" className={ICON} />}
              onClick={() => setSubscribeOpen(true)}
              disabled={!tieneConteo || suscrita || resumen.isFetching}
            />
          </>
        ) : null
      }
    />
  );

  if (!isAdmin) {
    return (
      <PageShell>
        {header}
        <ForbiddenNotice rol={session.rol} />
      </PageShell>
    );
  }

  const renderTabla = () => {
    if (!conc) return null;
    if (!tieneConteo) {
      return (
        <EmptyPanel
          variant="first-use"
          title="Sin jornadas de conteo cargadas para el ejercicio"
          description={`Aún no se registró el inventario físico ${ejercicio} para ${ambitoLabel}. Importa el conteo para ejecutar el cruce automático.`}
          action={
            <Button
              type="button"
              label="Importar conteo físico"
              icon={<Upload aria-hidden="true" className={ICON} />}
              outlined
              onClick={() => setImportOpen(true)}
              disabled={suscrita}
              className="min-h-[44px] w-full sm:w-auto"
            />
          }
        />
      );
    }
    if (discrepancias.status === 'loading' && !discrepancias.data) return <ReconciliationSkeleton tableOnly />;
    if (discrepancias.status === 'error' && !discrepancias.data) {
      return <ErrorPanel error={discrepancias.error} onRetry={discrepancias.reload} title="No se pudieron cargar las discrepancias" />;
    }
    const page = discrepancias.data;
    if (!page) return null;
    if (page.total === 0) {
      return (
        <EmptyPanel
          variant="no-results"
          title="Sin discrepancias en el período seleccionado"
          description={
            tipo === 'TODOS'
              ? 'El cruce no registró bienes en este ámbito.'
              : `No hay bienes con resultado «${tipo.toLowerCase()}» en ${ejercicio} para ${ambitoLabel}.`
          }
          action={
            tipo !== 'TODOS' ? (
              <Button type="button" label="Ver todos los resultados" text onClick={() => setTipo('TODOS')} className="min-h-[44px]" />
            ) : undefined
          }
        />
      );
    }
    return (
      <>
        {discrepancias.status === 'error' ? (
          <ErrorPanel error={discrepancias.error} onRetry={discrepancias.reload} title="No se pudo actualizar la página de discrepancias" />
        ) : null}
        <DiscrepanciesDataTable
          page={page}
          first={page.first}
          rows={paging.rows}
          onPage={(first, rows) => setPaging({ first, rows })}
          loading={discrepancias.isFetching}
          readOnly={suscrita}
          activeId={lastOpenedId}
          onOpen={(d, mode) => {
            setLastOpenedId(d.id);
            setDetail({ d, mode });
          }}
        />
      </>
    );
  };

  return (
    <PageShell>
      <Toast ref={toast} position="top-right" aria-live="polite" />
      <ConfirmDialog className="w-[95vw] max-w-[480px]" />
      {header}

      <PeriodAndScopeBar
        ejercicio={ejercicio}
        ejerciciosSugeridos={assetsOpsAdapter.ejerciciosSugeridos()}
        onEjercicioChange={(v) => changeAmbito({ ejercicio: v })}
        laboratorioId={laboratorioId}
        laboratorios={labs.data ?? []}
        laboratoriosLoading={labs.status === 'loading'}
        onLaboratorioChange={(v) => changeAmbito({ laboratorioId: v })}
        tipo={tipo}
        onTipoChange={(v) => {
          setTipo(v);
          setPaging((p) => ({ ...p, first: 0 }));
        }}
        tipoDisabled={!tieneConteo}
      />

      {resumen.status === 'loading' && !conc ? (
        <ReconciliationSkeleton />
      ) : resumen.status === 'error' && !conc ? (
        <ErrorPanel error={resumen.error} onRetry={reloadAll} title="No se pudo cargar la conciliación" />
      ) : conc ? (
        <>
          {suscrita ? <ImmutableActNotice hash={conc.hash_acta} suscritaEn={conc.suscrita_en} recien={recienSuscrita} /> : null}
          <PatrimonialBalanceCards conciliacion={conc} />
          {conc.conteo_archivo ? (
            <p className="-mt-2 text-xs text-gray-600">
              Conteo vinculado: <span className="font-medium">{conc.conteo_archivo}</span>
            </p>
          ) : null}
          {renderTabla()}
        </>
      ) : null}

      {conc ? (
        <>
          <PhysicalCountImportDialog
            visible={importOpen}
            onHide={() => setImportOpen(false)}
            ambito={ambito}
            ambitoLabel={ambitoLabel}
            suscrita={suscrita}
            onImported={(result) => {
              setImportOpen(false);
              setPaging((p) => ({ ...p, first: 0 }));
              reloadAll();
              showSuccessToast(toast, 'Conteo procesado', `${result.filas_procesadas.toLocaleString('es-PE')} bienes cruzados para ${ambitoLabel}.`);
            }}
          />
          <MefActSubscriptionDialog
            visible={subscribeOpen}
            onHide={() => setSubscribeOpen(false)}
            conciliacion={conc}
            ambitoLabel={ambitoLabel}
            onSubscribed={(c) => {
              setSubscribeOpen(false);
              setRecienSuscrita(true);
              reloadAll();
              showSuccessToast(toast, 'Acta MEF suscrita', `hash_acta ${c.hash_acta?.slice(0, 16) ?? ''}…`);
            }}
          />
        </>
      ) : null}

      <DiscrepancyDetailDialog
        discrepancia={detail?.d ?? null}
        mode={detail?.mode ?? 'ver'}
        onHide={() => setDetail(null)}
        onSubmit={async (observacion) => {
          if (!detail) return;
          try {
            await assetsOpsAdapter.regularizarDiscrepancia(ambito, detail.d.id, observacion);
            setDetail(null);
            reloadAll();
            showSuccessToast(toast, 'Discrepancia regularizada', detail.d.codigo_institucional);
          } catch (error) {
            showErrorToast(toast, error, 'No se pudo regularizar');
            throw error;
          }
        }}
      />
    </PageShell>
  );
}
