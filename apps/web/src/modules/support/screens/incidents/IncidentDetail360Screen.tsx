'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Card } from 'primereact/card';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Message } from 'primereact/message';
import { Timeline } from 'primereact/timeline';
import { Toast } from 'primereact/toast';
import {
  AlertTriangle,
  ArrowLeft,
  History,
  Server,
  XCircle
} from 'lucide-react';
import {
  isSupportAdapterError,
  obtenerSesionSupport,
  type CondicionTecnicaActivo,
  type SupportSessionDTO
} from '../../adapters/support-core';
import {
  getAllowedIncidentActions,
  supportIncidentsAdapter,
  type TicketDetalle360DTO,
  type TimelineEventoDTO
} from '../../adapters/support-incidents.adapter';
import {
  IncidentPriorityTag,
  IncidentStatusTag,
  SupportErrorPanel,
  SupportForbiddenPanel,
  SupportKpiSkeleton,
  SupportPageHeader,
  SupportTableSkeleton,
  formatDateTimePE,
  showSupportErrorToast
} from '../../shared/support-ui';
import { CancelarIncidenciaDialog } from './IncidentDialogs';
import {
  AsignacionTecnicoPanel,
  ConformidadCierrePanel,
  DiagnosticoAppendForm,
  EvidenciasPanel,
  MantenimientoCorrectivoForm
} from './IncidentStagePanels';

const ASSET_COND_SEVERITY: Record<CondicionTecnicaActivo, 'success' | 'danger' | 'warning'> = {
  OPERATIVO: 'success',
  EN_FALLA: 'danger',
  EN_MANTENIMIENTO: 'warning'
};

export function IncidentDetail360Screen({ incidentId }: { incidentId: string }) {
  const searchParams = useSearchParams();
  const toastRef = useRef<Toast | null>(null);

  const [sesion, setSesion] = useState<SupportSessionDTO>(() => obtenerSesionSupport());
  const [detalle, setDetalle] = useState<TicketDetalle360DTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [cancelOpen, setCancelOpen] = useState(false);

  useEffect(() => {
    setSesion(obtenerSesionSupport());
  }, [searchParams]);

  const preserveSimQuery = useMemo(() => {
    const p = new URLSearchParams();
    const rol = searchParams.get('rol');
    const sim = searchParams.get('simular');
    if (rol) p.set('rol', rol);
    if (sim) p.set('simular', sim);
    const s = p.toString();
    return s ? `?${s}` : '';
  }, [searchParams]);

  const loadDetail = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await supportIncidentsAdapter.obtenerDetalle(incidentId, signal);
        setDetalle(res);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err);
        showSupportErrorToast(toastRef, err, 'Error al cargar detalle de incidencia');
      } finally {
        setLoading(false);
      }
    },
    [incidentId]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadDetail(controller.signal);
    return () => controller.abort();
  }, [loadDetail, reloadNonce]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Toast ref={toastRef} position="top-right" />
        <SupportKpiSkeleton count={3} />
        <SupportTableSkeleton rows={6} columns={4} label="Cargando ficha 360 de incidencia" />
      </div>
    );
  }

  if (error || !detalle) {
    if (isSupportAdapterError(error) && error.status === 403) {
      return (
        <div className="space-y-6">
          <Toast ref={toastRef} position="top-right" />
          <SupportForbiddenPanel rol={sesion.rol} recurso={`Incidencia ${incidentId}`} />
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <Toast ref={toastRef} position="top-right" />
        <SupportPageHeader
          crumbs={[
            { label: 'Soporte y Mesa de Ayuda' },
            { label: 'Incidencias', href: `/incidencias${preserveSimQuery}` },
            { label: incidentId }
          ]}
          title="Detalle de incidencia no disponible"
          actions={
            <Link href={`/incidencias${preserveSimQuery}`}>
              <Button
                type="button"
                label="Volver a Incidencias"
                icon={<ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />}
                outlined
              />
            </Link>
          }
        />
        <SupportErrorPanel
          error={error}
          onRetry={() => setReloadNonce((n) => n + 1)}
          title={
            isSupportAdapterError(error) && error.status === 404
              ? 'Incidencia no encontrada (404)'
              : 'No se pudo cargar la incidencia'
          }
        />
      </div>
    );
  }

  const { ticket, diagnosticos, correctivos, evidencias, timeline } = detalle;
  const allowed = getAllowedIncidentActions(ticket.estado, sesion.rol);

  return (
    <div className="space-y-6">
      <Toast ref={toastRef} position="top-right" />

      <SupportPageHeader
        crumbs={[
          { label: 'Soporte y Mesa de Ayuda' },
          { label: 'Incidencias', href: `/incidencias${preserveSimQuery}` },
          { label: ticket.codigoTicket }
        ]}
        title={ticket.tituloFalla}
        subtitle={
          <>
            Ticket <span className="font-mono font-semibold tabular-nums">{ticket.codigoTicket}</span>{' '}
            · Reportado por {ticket.reportadoPorNombre} el {formatDateTimePE(ticket.fechaCreacion)} ·
            Rol vigente: <strong className="text-gray-900">{sesion.rol}</strong>
          </>
        }
        actions={
          <>
            <Link href={`/incidencias${preserveSimQuery}`}>
              <Button
                type="button"
                label="Volver a Incidencias"
                icon={<ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />}
                outlined
              />
            </Link>
            {allowed.canCancel ? (
              <Button
                type="button"
                label="Cancelar incidencia"
                icon={<XCircle className="mr-2 h-4 w-4" aria-hidden="true" />}
                severity="danger"
                outlined
                onClick={() => setCancelOpen(true)}
              />
            ) : null}
          </>
        }
      />

      {/* Grid 12 cols: izquierda 8 cols (ficha + etapas), derecha 4 cols (Timeline inmutable) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* CMP-001: TicketHeader360 */}
          <Card
            className="border border-gray-200 shadow-card"
            pt={{ body: { className: 'p-5' }, content: { className: 'p-0 space-y-4' } }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-base font-bold text-brand-secondary tabular-nums">
                  {ticket.codigoTicket}
                </span>
                <IncidentStatusTag status={ticket.estado} />
                <IncidentPriorityTag priority={ticket.prioridad} />
                <Tag severity="secondary" value={ticket.categoriaFalla} />
              </div>
              <span className="text-xs text-gray-500 tabular-nums">
                Versión {ticket.version} · Act. {formatDateTimePE(ticket.actualizadoEn)}
              </span>
            </div>

            {ticket.afectaPracticaEnCurso ? (
              <Message
                severity="warn"
                className="w-full justify-start"
                content={
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Incidencia crítica: afecta una práctica académica en curso.
                    </span>
                  </div>
                }
              />
            ) : null}

            {ticket.estado === 'RESUELTA' ? (
              <Message
                severity="info"
                className="w-full justify-start"
                text="Cierre tácito en 7 días: si el responsable de laboratorio no aprueba o reabre la incidencia en 7 días calendario, pasará automáticamente a CERRADA."
              />
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-brand border border-gray-200 bg-accent-ivory p-3.5 space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                  Activo patrimonial afectado
                </span>
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-brand-primary shrink-0" aria-hidden="true" />
                  <p className="font-semibold text-gray-900">{ticket.activoDenominacion}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-700">
                  <span className="font-mono tabular-nums">{ticket.codigoPatrimonial}</span>
                  <Tag
                    severity={ticket.activoCondicionTecnica ? ASSET_COND_SEVERITY[ticket.activoCondicionTecnica] : undefined}
                    value={ticket.activoCondicionTecnica ?? 'SIN DATO'}
                  />
                </div>
              </div>

              <div className="rounded-brand border border-gray-200 bg-accent-ivory p-3.5 space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                  Laboratorio y técnico asignado
                </span>
                <p className="font-semibold text-gray-900">
                  {ticket.laboratorioCodigo} · {ticket.laboratorioNombre}
                </p>
                <p className="text-xs text-gray-700">
                  Técnico:{' '}
                  <strong>{ticket.tecnicoAsignadoNombre ?? 'Pendiente de asignación'}</strong>
                </p>
              </div>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1">
                Descripción de la falla
              </h2>
              <p className="text-sm text-gray-800 whitespace-pre-line">{ticket.descripcion}</p>
            </div>

            {ticket.motivoCancelacion ? (
              <Message
                severity="error"
                className="w-full justify-start"
                text={`Motivo de cancelación: ${ticket.motivoCancelacion}`}
              />
            ) : null}

            {ticket.observacionReapertura ? (
              <Message
                severity="warn"
                className="w-full justify-start"
                text={`Última observación de reapertura: ${ticket.observacionReapertura}`}
              />
            ) : null}
          </Card>

          {/* CMP-002: Asignación (solo REGISTRADA + ADMIN|RESPONSABLE_LAB) */}
          {allowed.canAssign ? (
            <AsignacionTecnicoPanel
              ticket={ticket}
              sesion={sesion}
              onUpdated={setDetalle}
              toastRef={toastRef}
            />
          ) : null}

          {/* CMP-006: Conformidad dual (solo RESUELTA + RESPONSABLE_LAB) */}
          {allowed.canConformity ? (
            <ConformidadCierrePanel
              ticket={ticket}
              sesion={sesion}
              onUpdated={setDetalle}
              toastRef={toastRef}
            />
          ) : null}

          {/* CMP-003: Diagnóstico append-only */}
          <DiagnosticoAppendForm
            ticket={ticket}
            diagnosticos={diagnosticos}
            canEdit={allowed.canDiagnose}
            sesion={sesion}
            onUpdated={setDetalle}
            toastRef={toastRef}
          />

          {/* CMP-004: Mantenimiento correctivo */}
          <MantenimientoCorrectivoForm
            ticket={ticket}
            correctivos={correctivos}
            canEdit={allowed.canCorrective}
            sesion={sesion}
            onUpdated={setDetalle}
            toastRef={toastRef}
          />

          {/* CMP-005: Evidencias */}
          <EvidenciasPanel
            ticket={ticket}
            evidencias={evidencias}
            canUpload={allowed.canUploadEvidence}
            sesion={sesion}
            onUpdated={setDetalle}
            toastRef={toastRef}
          />
        </div>

        {/* CMP-007: BitacoraTimeline (columna derecha) */}
        <aside className="lg:col-span-4" aria-label="Bitácora inmutable de eventos">
          <Card
            className="border border-gray-200 shadow-card lg:sticky lg:top-6"
            pt={{ body: { className: 'p-5' }, content: { className: 'p-0' } }}
          >
            <div className="flex items-center gap-2 mb-4 border-b border-gray-200 pb-3">
              <History className="h-5 w-5 text-brand-primary" aria-hidden="true" />
              <h2 className="font-heading text-lg font-semibold text-gray-900">
                Bitácora inmutable
              </h2>
            </div>

            <Timeline
              value={timeline}
              align="left"
              className="text-sm"
              marker={(_item: TimelineEventoDTO) => (
                <span
                  aria-hidden="true"
                  className="flex h-3 w-3 rounded-full bg-brand-primary ring-4 ring-accent-ivory"
                />
              )}
              content={(item: TimelineEventoDTO) => (
                <div className="pb-5 space-y-1">
                  <p className="font-semibold text-gray-900">{item.titulo}</p>
                  <p className="text-xs text-gray-700">{item.detalle}</p>
                  <p className="text-xs text-gray-500 tabular-nums">
                    {item.actorNombre} ({item.actorRol}) · {formatDateTimePE(item.fecha)}
                  </p>
                </div>
              )}
            />
          </Card>
        </aside>
      </div>

      <CancelarIncidenciaDialog
        visible={cancelOpen}
        ticket={ticket}
        onHide={() => setCancelOpen(false)}
        sesion={sesion}
        onCancelled={() => setReloadNonce((n) => n + 1)}
        toastRef={toastRef}
      />
    </div>
  );
}
