'use client';

/**
 * CMP-003 · MovementsDataTable (SCR-013 · RF-042, RF-043, RF-048).
 * Vista Fija: contenedor de altura acotada + `scrollHeight="flex"` ⇒ cabecera y
 * paginador siempre visibles, solo las filas se desplazan. Paginación de
 * servidor (`lazy`). Historial inmutable: no hay editar ni eliminar; las
 * acciones solo hacen avanzar el estado y se filtran por rol y estado.
 */
import React from 'react';
import { DataTable, type DataTableStateEvent } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Tooltip } from 'primereact/tooltip';
import { ArrowRight, Ban, Check, FileDown, Gavel, PackageCheck, Stamp, Truck, Undo2 } from 'lucide-react';
import type { RolOps } from '../adapters/ops-session.adapter';
import type { ExpedienteBajaDTO, PageDTO, PrestamoDTO, TrasladoDTO } from '../adapters/assets-ops.types';
import { formatDate, formatDateTime } from '../ops-shared/components';
import { EtapasBaja, PrestamoTag, SituacionTag, TrasladoTag } from './movement-visual';

const HIDE_MOBILE = 'hidden md:table-cell';
const BTN = 'min-h-[44px] whitespace-nowrap';
const ICON = 'mr-2 h-4 w-4';

export type TrasladoAction = 'APROBAR' | 'RECIBIR' | 'CANCELAR' | 'PAPELETA';
export type BajaAction = 'DICTAMEN' | 'AUTORIZAR';
export type PrestamoAction = 'DEVOLUCION';

interface ShellProps<T> {
  page: PageDTO<T>;
  rows: number;
  onPage: (first: number, rows: number) => void;
  loading: boolean;
  ariaLabel: string;
  activeId?: string | null;
  children: React.ReactNode;
  minWidth: string;
}

function TableShell<T extends { id: string }>({ page, rows, onPage, loading, ariaLabel, activeId, children, minWidth }: ShellProps<T>) {
  return (
    <div className="flex h-[calc(100dvh-14rem)] min-h-[420px] flex-col overflow-hidden rounded-brand border border-gray-200 bg-card shadow-card">
      <Tooltip target=".mov-ellipsis" position="top" showDelay={250} />
      <DataTable
        value={page.items}
        dataKey="id"
        lazy
        paginator
        first={page.first}
        rows={rows}
        totalRecords={page.total}
        onPage={(e: DataTableStateEvent) => onPage(e.first, e.rows)}
        rowsPerPageOptions={[10, 20, 50]}
        paginatorTemplate="RowsPerPageDropdown FirstPageLink PrevPageLink CurrentPageReport NextPageLink LastPageLink"
        currentPageReportTemplate="{first}–{last} de {totalRecords}"
        loading={loading}
        scrollable
        scrollHeight="flex"
        stripedRows
        rowClassName={(row: T) => (row.id === activeId ? 'bg-accent-ivory' : '')}
        tableStyle={{ minWidth }}
        className="flex min-h-0 flex-1 flex-col text-sm [&_.p-paginator]:flex-wrap [&_.p-paginator]:gap-1"
        aria-label={ariaLabel}
      >
        {children}
      </DataTable>
    </div>
  );
}

function Ellipsis({ text, max = 'max-w-[16rem]' }: { text: string; max?: string }) {
  return (
    <span className={`mov-ellipsis block truncate ${max}`} data-pr-tooltip={text}>
      {text}
    </span>
  );
}

function ActivoCell({ codigo, descripcion }: { codigo: string; descripcion: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="whitespace-nowrap font-mono text-xs tabular-nums text-gray-900">{codigo}</span>
      <Ellipsis text={descripcion} max="max-w-[14rem] text-xs text-gray-600" />
    </div>
  );
}

/* ------------------------------ Traslados ------------------------------ */

export function allowedTrasladoActions(t: TrasladoDTO, rol: RolOps, labSesion: string | null): TrasladoAction[] {
  const out: TrasladoAction[] = [];
  const pendiente = t.estado === 'PENDIENTE_APROBACION' || t.estado === 'PENDIENTE_RECEPCION';
  if (rol === 'ADMIN' && t.estado === 'PENDIENTE_APROBACION') out.push('APROBAR');
  if (t.estado === 'PENDIENTE_RECEPCION' && (rol === 'ADMIN' || (rol === 'RESPONSABLE_LAB' && labSesion === t.laboratorio_destino.id))) out.push('RECIBIR');
  if (pendiente && (rol === 'ADMIN' || (rol === 'RESPONSABLE_LAB' && labSesion === t.laboratorio_origen.id))) out.push('CANCELAR');
  if (t.estado === 'APLICADO') out.push('PAPELETA');
  return out;
}

export function TrasladosTable({
  page,
  rows,
  onPage,
  loading,
  rol,
  labSesion,
  onAction,
  downloadingId,
  activeId
}: {
  page: PageDTO<TrasladoDTO>;
  rows: number;
  onPage: (first: number, rows: number) => void;
  loading: boolean;
  rol: RolOps;
  labSesion: string | null;
  onAction: (t: TrasladoDTO, action: TrasladoAction) => void;
  downloadingId: string | null;
  activeId?: string | null;
}) {
  return (
    <TableShell page={page} rows={rows} onPage={onPage} loading={loading} ariaLabel="Solicitudes de traslado" activeId={activeId} minWidth="64rem">
      <Column
        header="Solicitud"
        body={(t: TrasladoDTO) => (
          <div className="flex flex-col">
            <span className="whitespace-nowrap font-mono text-xs font-semibold tabular-nums">{t.codigo_solicitud}</span>
            <span className="whitespace-nowrap text-xs tabular-nums text-gray-600">{formatDate(t.solicitado_en)}</span>
          </div>
        )}
        style={{ minWidth: '9rem' }}
      />
      <Column header="Bien" body={(t: TrasladoDTO) => <ActivoCell codigo={t.activo.codigo_institucional} descripcion={t.activo.descripcion} />} style={{ minWidth: '14rem' }} />
      <Column
        header="Origen → destino"
        headerClassName={HIDE_MOBILE}
        bodyClassName={HIDE_MOBILE}
        body={(t: TrasladoDTO) => (
          <div className="flex flex-col gap-0.5">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums">
              {t.laboratorio_origen.codigo_sala}
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 text-gray-500" />
              <span className="font-semibold">{t.laboratorio_destino.codigo_sala}</span>
              <span className="sr-only">
                Desde {t.laboratorio_origen.codigo_sala} hacia {t.laboratorio_destino.codigo_sala}
              </span>
            </span>
            <span className="text-xs text-gray-600">{t.inter_facultad ? 'Entre facultades' : 'Misma facultad'}</span>
          </div>
        )}
        style={{ minWidth: '12rem' }}
      />
      <Column
        header="Motivo"
        headerClassName={HIDE_MOBILE}
        bodyClassName={HIDE_MOBILE}
        body={(t: TrasladoDTO) => <Ellipsis text={t.motivo} />}
        style={{ minWidth: '14rem' }}
      />
      <Column
        header="Estado"
        body={(t: TrasladoDTO) => (
          <div className="flex flex-col gap-1">
            <TrasladoTag estado={t.estado} />
            {t.documento_sustento ? <span className="whitespace-nowrap text-xs tabular-nums text-gray-600">Doc. {t.documento_sustento}</span> : null}
          </div>
        )}
        style={{ minWidth: '12rem' }}
      />
      <Column
        header="Acciones"
        frozen
        alignFrozen="right"
        body={(t: TrasladoDTO) => {
          const actions = allowedTrasladoActions(t, rol, labSesion);
          if (actions.length === 0) return <span className="text-xs text-gray-500">Sin acciones</span>;
          return (
            <div className="flex flex-wrap gap-1">
              {actions.includes('APROBAR') ? (
                <Button type="button" label="Aprobar" size="small" outlined icon={<Stamp aria-hidden="true" className={ICON} />} onClick={() => onAction(t, 'APROBAR')} aria-label={`Aprobar traslado ${t.codigo_solicitud}`} className={BTN} />
              ) : null}
              {actions.includes('RECIBIR') ? (
                <Button type="button" label="Recibir" size="small" outlined icon={<PackageCheck aria-hidden="true" className={ICON} />} onClick={() => onAction(t, 'RECIBIR')} aria-label={`Registrar recepción de ${t.codigo_solicitud}`} className={BTN} />
              ) : null}
              {actions.includes('CANCELAR') ? (
                <Button type="button" label="Cancelar" size="small" text severity="danger" icon={<Ban aria-hidden="true" className={ICON} />} onClick={() => onAction(t, 'CANCELAR')} aria-label={`Cancelar solicitud ${t.codigo_solicitud}`} className={BTN} />
              ) : null}
              {actions.includes('PAPELETA') ? (
                <Button
                  type="button"
                  label="Papeleta"
                  size="small"
                  text
                  icon={<FileDown aria-hidden="true" className={ICON} />}
                  onClick={() => onAction(t, 'PAPELETA')}
                  loading={downloadingId === t.id}
                  aria-label={`Descargar papeleta PDF de ${t.codigo_solicitud}`}
                  className={BTN}
                />
              ) : null}
            </div>
          );
        }}
        style={{ minWidth: '13rem' }}
      />
    </TableShell>
  );
}

/* ------------------------------ Bajas ------------------------------ */

export function BajasTable({
  page,
  rows,
  onPage,
  loading,
  rol,
  onAction,
  activeId
}: {
  page: PageDTO<ExpedienteBajaDTO>;
  rows: number;
  onPage: (first: number, rows: number) => void;
  loading: boolean;
  rol: RolOps;
  onAction: (b: ExpedienteBajaDTO, action: BajaAction) => void;
  activeId?: string | null;
}) {
  return (
    <TableShell page={page} rows={rows} onPage={onPage} loading={loading} ariaLabel="Expedientes de baja patrimonial" activeId={activeId} minWidth="62rem">
      <Column
        header="Expediente"
        body={(b: ExpedienteBajaDTO) => (
          <div className="flex flex-col">
            <span className="whitespace-nowrap font-mono text-xs font-semibold tabular-nums">{b.codigo_expediente}</span>
            <span className="whitespace-nowrap text-xs tabular-nums text-gray-600">{formatDate(b.solicitado_en)}</span>
          </div>
        )}
        style={{ minWidth: '9rem' }}
      />
      <Column header="Bien" body={(b: ExpedienteBajaDTO) => <ActivoCell codigo={b.activo.codigo_institucional} descripcion={b.activo.descripcion} />} style={{ minWidth: '14rem' }} />
      <Column
        header="Laboratorio"
        headerClassName={HIDE_MOBILE}
        bodyClassName={HIDE_MOBILE}
        body={(b: ExpedienteBajaDTO) => <span className="whitespace-nowrap tabular-nums">{b.laboratorio.codigo_sala}</span>}
        style={{ minWidth: '8rem' }}
      />
      <Column header="Motivo" headerClassName={HIDE_MOBILE} bodyClassName={HIDE_MOBILE} body={(b: ExpedienteBajaDTO) => <Ellipsis text={b.motivo} />} style={{ minWidth: '14rem' }} />
      <Column
        header="Etapa"
        headerClassName={HIDE_MOBILE}
        bodyClassName={HIDE_MOBILE}
        body={(b: ExpedienteBajaDTO) => (
          <div className="flex flex-col gap-1">
            <EtapasBaja baja={b} />
            {b.dictamen ? <span className="whitespace-nowrap text-xs tabular-nums text-gray-600">{b.dictamen.numero_informe}</span> : null}
          </div>
        )}
        style={{ minWidth: '10rem' }}
      />
      <Column
        header="Situación"
        body={(b: ExpedienteBajaDTO) => (
          <div className="flex flex-col gap-1">
            <SituacionTag situacion={b.situacion_patrimonial} />
            {b.numero_resolucion ? <span className="whitespace-nowrap text-xs tabular-nums text-gray-600">{b.numero_resolucion}</span> : null}
          </div>
        )}
        style={{ minWidth: '10rem' }}
      />
      <Column
        header="Acciones"
        frozen
        alignFrozen="right"
        body={(b: ExpedienteBajaDTO) => {
          const enTramite = b.situacion_patrimonial === 'BAJA_EN_TRAMITE';
          if (rol === 'TECNICO' && enTramite && !b.dictamen) {
            return (
              <Button type="button" label="Dictamen" size="small" outlined icon={<Gavel aria-hidden="true" className={ICON} />} onClick={() => onAction(b, 'DICTAMEN')} aria-label={`Emitir dictamen técnico de ${b.codigo_expediente}`} className={BTN} />
            );
          }
          if (rol === 'ADMIN' && enTramite) {
            return (
              <Button
                type="button"
                label="Autorizar baja"
                size="small"
                outlined
                severity="danger"
                icon={<Check aria-hidden="true" className={ICON} />}
                onClick={() => onAction(b, 'AUTORIZAR')}
                disabled={!b.dictamen}
                tooltip={b.dictamen ? undefined : 'Requiere dictamen técnico previo'}
                tooltipOptions={{ showOnDisabled: true, position: 'left' }}
                aria-label={`Autorizar baja definitiva de ${b.codigo_expediente}`}
                className={BTN}
              />
            );
          }
          return <span className="text-xs text-gray-500">{b.situacion_patrimonial === 'DE_BAJA' ? `Autorizada ${formatDate(b.autorizado_en)}` : 'Sin acciones'}</span>;
        }}
        style={{ minWidth: '11rem' }}
      />
    </TableShell>
  );
}

/* ------------------------------ Préstamos ------------------------------ */

export function PrestamosTable({
  page,
  rows,
  onPage,
  loading,
  rol,
  labSesion,
  onAction,
  activeId
}: {
  page: PageDTO<PrestamoDTO>;
  rows: number;
  onPage: (first: number, rows: number) => void;
  loading: boolean;
  rol: RolOps;
  labSesion: string | null;
  onAction: (p: PrestamoDTO, action: PrestamoAction) => void;
  activeId?: string | null;
}) {
  return (
    <TableShell page={page} rows={rows} onPage={onPage} loading={loading} ariaLabel="Préstamos externos" activeId={activeId} minWidth="60rem">
      <Column
        header="Préstamo"
        body={(p: PrestamoDTO) => (
          <div className="flex flex-col">
            <span className="whitespace-nowrap font-mono text-xs font-semibold tabular-nums">{p.codigo_prestamo}</span>
            <span className="whitespace-nowrap text-xs tabular-nums text-gray-600">{formatDate(p.prestado_en)}</span>
          </div>
        )}
        style={{ minWidth: '9rem' }}
      />
      <Column header="Bien" body={(p: PrestamoDTO) => <ActivoCell codigo={p.activo.codigo_institucional} descripcion={p.activo.descripcion} />} style={{ minWidth: '14rem' }} />
      <Column header="Prestatario" headerClassName={HIDE_MOBILE} bodyClassName={HIDE_MOBILE} body={(p: PrestamoDTO) => <Ellipsis text={p.prestatario} />} style={{ minWidth: '14rem' }} />
      <Column
        header="Devolución"
        headerClassName={HIDE_MOBILE}
        bodyClassName={HIDE_MOBILE}
        body={(p: PrestamoDTO) => (
          <div className="flex flex-col text-xs tabular-nums">
            <span>Prevista: {formatDate(p.devolucion_prevista)}</span>
            {p.devuelto_en ? <span className="text-gray-600">Real: {formatDateTime(p.devuelto_en)}</span> : null}
          </div>
        )}
        style={{ minWidth: '10rem' }}
      />
      <Column header="Estado" body={(p: PrestamoDTO) => <PrestamoTag prestamo={p} />} style={{ minWidth: '10rem' }} />
      <Column
        header="Acciones"
        frozen
        alignFrozen="right"
        body={(p: PrestamoDTO) =>
          !p.devuelto_en && (rol === 'ADMIN' || (rol === 'RESPONSABLE_LAB' && labSesion === p.laboratorio.id)) ? (
            <Button
              type="button"
              label="Registrar devolución"
              size="small"
              outlined
              icon={<Undo2 aria-hidden="true" className={ICON} />}
              onClick={() => onAction(p, 'DEVOLUCION')}
              aria-label={`Registrar devolución de ${p.codigo_prestamo}`}
              className={BTN}
            />
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-gray-500">
              {p.devuelto_en ? null : <Truck aria-hidden="true" className="h-3.5 w-3.5" />}
              {p.devuelto_en ? 'Cerrado' : 'Sin acciones'}
            </span>
          )
        }
        style={{ minWidth: '12rem' }}
      />
    </TableShell>
  );
}
