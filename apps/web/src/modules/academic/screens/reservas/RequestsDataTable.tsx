'use client';

import React, { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Dialog } from 'primereact/dialog';
import { InputTextarea } from 'primereact/inputtextarea';
import { Check, ClipboardCheck, X } from 'lucide-react';
import {
  formatDateShort,
  formatTime24,
  useIsMobile
} from '../../lib/hooks';
import { AcademicField } from '../../components/AcademicCommon';
import type { ReservaExtraordinariaDTO } from '../../adapters/academic.adapter';

export interface RequestsDataTableProps {
  reservas: ReservaExtraordinariaDTO[];
  actionLoading: boolean;
  onApprove: (reservaId: string) => Promise<void>;
  onReject: (reservaId: string, motivo: string) => Promise<void>;
  onOpenReadiness: (reserva: ReservaExtraordinariaDTO) => void;
}

export function RequestsDataTable({
  reservas,
  actionLoading,
  onApprove,
  onReject,
  onOpenReadiness
}: RequestsDataTableProps) {
  const isMobile = useIsMobile(768);
  const [rejectTarget, setRejectTarget] =
    useState<ReservaExtraordinariaDTO | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | undefined>();

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 5) {
      setRejectError('Ingresa el motivo formal de rechazo (mínimo 5 caracteres).');
      return;
    }
    setRejectError(undefined);
    await onReject(rejectTarget.id, rejectReason.trim());
    setRejectTarget(null);
    setRejectReason('');
  };

  const renderEstado = (r: ReservaExtraordinariaDTO) => {
    const sev =
      r.estado === 'APROBADA'
        ? 'success'
        : r.estado === 'RECHAZADA'
          ? 'danger'
          : 'warning';
    return <Tag value={r.estado} severity={sev} />;
  };

  const renderActions = (r: ReservaExtraordinariaDTO) => (
    <div className="flex items-center justify-end gap-1.5">
      <Button
        type="button"
        icon={<ClipboardCheck className="w-4 h-4" aria-hidden="true" />}
        outlined
        severity="info"
        aria-label={`Auditar preparación de ${r.laboratorio_codigo} para ${r.motivo}`}
        onClick={() => onOpenReadiness(r)}
        className="min-h-[44px] min-w-[44px]"
      />
      <Button
        type="button"
        icon={<Check className="w-4 h-4" aria-hidden="true" />}
        outlined
        severity="success"
        disabled={r.estado === 'APROBADA' || actionLoading}
        aria-label={`Aprobar reserva ${r.motivo}`}
        onClick={() => void onApprove(r.id)}
        className="min-h-[44px] min-w-[44px]"
      />
      <Button
        type="button"
        icon={<X className="w-4 h-4" aria-hidden="true" />}
        outlined
        severity="danger"
        disabled={r.estado === 'RECHAZADA' || actionLoading}
        aria-label={`Rechazar reserva ${r.motivo}`}
        onClick={() => {
          setRejectTarget(r);
          setRejectReason('');
          setRejectError(undefined);
        }}
        className="min-h-[44px] min-w-[44px]"
      />
    </div>
  );

  return (
    <>
      <Card
        title="Bandeja de Solicitudes y Auditoría Previa"
        className="border border-border rounded-2xl shadow-sm"
      >
        {isMobile ? (
          <div className="space-y-3">
            {reservas.map((r) => (
              <div
                key={r.id}
                className="border border-border rounded-xl p-3 bg-background space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-foreground">
                      {r.motivo}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {r.laboratorio_codigo} · {r.solicitante_nombre}
                    </p>
                  </div>
                  {renderEstado(r)}
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                  <span>
                    {formatDateShort(r.fecha_inicio)} {formatTime24(r.fecha_inicio)}–{formatTime24(r.fecha_fin)}
                  </span>
                  <span>
                    Aforo {r.aforo_requerido}/{r.capacidad_sala}
                  </span>
                </div>
                <div className="pt-1 flex justify-end">{renderActions(r)}</div>
              </div>
            ))}
          </div>
        ) : (
          <DataTable
            value={reservas}
            dataKey="id"
            scrollable
            scrollHeight="380px"
            paginator
            rows={10}
            rowsPerPageOptions={[10, 20]}
            emptyMessage="No hay solicitudes registradas."
            className="text-sm"
          >
            <Column
              field="laboratorio_codigo"
              header="Sala"
              sortable
              body={(r: ReservaExtraordinariaDTO) => (
                <span className="font-mono font-semibold tabular-nums">
                  {r.laboratorio_codigo}
                </span>
              )}
              style={{ width: '5.5rem' }}
            />
            <Column field="motivo" header="Motivo / Actividad" sortable />
            <Column field="solicitante_nombre" header="Solicitante" />
            <Column
              header="Fecha y Franja"
              body={(r: ReservaExtraordinariaDTO) => (
                <span className="tabular-nums whitespace-nowrap">
                  {formatDateShort(r.fecha_inicio)} · {formatTime24(r.fecha_inicio)}–{formatTime24(r.fecha_fin)}
                </span>
              )}
            />
            <Column
              header="Aforo"
              body={(r: ReservaExtraordinariaDTO) => (
                <span className="tabular-nums">
                  {r.aforo_requerido}/{r.capacidad_sala}
                </span>
              )}
              style={{ width: '5.5rem' }}
            />
            <Column header="Estado" body={renderEstado} style={{ width: '8rem' }} />
            <Column
              header="Acciones"
              body={renderActions}
              align="right"
              frozen
              alignFrozen="right"
              style={{ width: '10.5rem' }}
            />
          </DataTable>
        )}
      </Card>

      <Dialog
        visible={Boolean(rejectTarget)}
        onHide={() => setRejectTarget(null)}
        header="Rechazar Solicitud de Reserva"
        dismissableMask={false}
        modal
        className="w-[95vw] max-w-[460px]"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              label="Cancelar"
              outlined
              disabled={actionLoading}
              onClick={() => setRejectTarget(null)}
              className="min-h-[44px]"
            />
            <Button
              type="submit"
              form="reject-reserva-form"
              label="Confirmar Rechazo"
              severity="danger"
              loading={actionLoading}
              className="min-h-[44px]"
            />
          </div>
        }
      >
        <form
          id="reject-reserva-form"
          onSubmit={(e) => void handleConfirmReject(e)}
          className="space-y-4 pt-1"
        >
          <p className="text-sm text-muted-foreground">
            Reserva: <strong className="text-foreground">{rejectTarget?.motivo}</strong>
          </p>
          <AcademicField
            id="reject-reason"
            label="Motivo formal de rechazo"
            required
            error={rejectError}
          >
            <InputTextarea
              id="reject-reason"
              value={rejectReason}
              rows={3}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Ej. Mantenimiento eléctrico programado en el pabellón..."
              className="w-full text-base md:text-sm"
            />
          </AcademicField>
        </form>
      </Dialog>
    </>
  );
}
