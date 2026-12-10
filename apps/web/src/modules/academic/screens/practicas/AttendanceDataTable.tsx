'use client';

import React, { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { InputText } from 'primereact/inputtext';
import { Card } from 'primereact/card';
import { Check, QrCode, X } from 'lucide-react';
import type { AsistenciaRegistroDTO } from '../../adapters/academic.adapter';
import { formatTime24, useIsMobile } from '../../lib/hooks';

export interface AttendanceDataTableProps {
  rows: AsistenciaRegistroDTO[];
  sessionOpen: boolean;
  sessionClosed: boolean;
  onToggleAttendance: (
    record: AsistenciaRegistroDTO,
    presente: boolean
  ) => Promise<void>;
  onScanQrSubmit: (qrOrCode: string) => Promise<void>;
}

export function AttendanceDataTable({
  rows,
  sessionOpen,
  sessionClosed,
  onToggleAttendance,
  onScanQrSubmit
}: AttendanceDataTableProps) {
  const isMobile = useIsMobile(768);
  const [qrInput, setQrInput] = useState('');
  const [submittingQr, setSubmittingQr] = useState(false);

  const handleQrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrInput.trim() || !sessionOpen) return;
    setSubmittingQr(true);
    try {
      await onScanQrSubmit(qrInput.trim());
      setQrInput('');
    } finally {
      setSubmittingQr(false);
    }
  };

  const renderStatus = (row: AsistenciaRegistroDTO) => {
    if (row.presente) {
      return (
        <Tag
          value={row.metodo === 'QR' ? 'Presente · QR' : 'Presente · Manual'}
          severity="success"
        />
      );
    }
    return <Tag value="Pendiente" severity="warning" />;
  };

  const renderActions = (row: AsistenciaRegistroDTO) => (
    <div className="flex items-center justify-end gap-1.5">
      <Button
        type="button"
        icon={<Check className="w-4 h-4" aria-hidden="true" />}
        label={isMobile ? 'Presente' : undefined}
        severity="success"
        outlined={!row.presente}
        disabled={!sessionOpen || sessionClosed}
        aria-label={`Marcar presente a ${row.nombre_estudiante}`}
        onClick={() => void onToggleAttendance(row, true)}
        className="min-h-[44px] min-w-[44px]"
      />
      <Button
        type="button"
        icon={<X className="w-4 h-4" aria-hidden="true" />}
        label={isMobile ? 'Falta' : undefined}
        severity="secondary"
        outlined={row.presente}
        disabled={!sessionOpen || sessionClosed || !row.presente}
        aria-label={`Marcar pendiente a ${row.nombre_estudiante}`}
        onClick={() => void onToggleAttendance(row, false)}
        className="min-h-[44px] min-w-[44px]"
      />
    </div>
  );

  return (
    <Card
      title={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-base font-bold text-foreground">
            Control de Asistencia
          </span>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {rows.filter((r) => r.presente).length} de {rows.length} presentes
          </span>
        </div>
      }
      className="border border-border rounded-2xl shadow-sm"
    >
      <form
        onSubmit={(e) => void handleQrSubmit(e)}
        className="flex flex-col sm:flex-row gap-2 mb-4"
      >
        <InputText
          value={qrInput}
          onChange={(e) => setQrInput(e.target.value)}
          placeholder="Escanear token QR o código de estudiante (ej. 20220134)"
          disabled={!sessionOpen || sessionClosed}
          aria-label="Código QR o código de estudiante"
          className="flex-1 min-h-[44px] text-base md:text-sm"
        />
        <Button
          type="submit"
          label="Registrar QR"
          icon={<QrCode className="w-4 h-4 mr-1.5" aria-hidden="true" />}
          loading={submittingQr}
          disabled={!sessionOpen || sessionClosed || !qrInput.trim()}
          className="min-h-[44px]"
        />
      </form>

      {isMobile ? (
        <div className="space-y-3">
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              {sessionOpen
                ? 'No hay estudiantes asignados o coincidentes con la búsqueda.'
                : 'Inicia una sesión para registrar asistencia de los estudiantes.'}
            </p>
          ) : (
            rows.map((row) => (
              <div
                key={row.id}
                className="border border-border rounded-xl p-3 bg-background space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-foreground">
                      {row.nombre_estudiante}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {row.codigo_estudiante} · Puesto {row.puesto_etiqueta}
                    </p>
                  </div>
                  {renderStatus(row)}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Hora: {row.registrado_en ? formatTime24(row.registrado_en) : '--:--'}
                  </span>
                  {renderActions(row)}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <DataTable
          value={rows}
          dataKey="id"
          scrollable
          scrollHeight="420px"
          paginator
          rows={10}
          rowsPerPageOptions={[10, 20, 40]}
          emptyMessage={
            sessionOpen
              ? 'No hay estudiantes coincidentes con la búsqueda.'
              : 'Inicia la sesión para habilitar el control de asistencia.'
          }
          className="text-sm"
        >
          <Column
            field="codigo_estudiante"
            header="Código"
            sortable
            body={(r: AsistenciaRegistroDTO) => (
              <span className="font-mono tabular-nums font-medium">
                {r.codigo_estudiante}
              </span>
            )}
            style={{ width: '7.5rem' }}
          />
          <Column field="nombre_estudiante" header="Estudiante" sortable />
          <Column
            field="puesto_etiqueta"
            header="Puesto"
            body={(r: AsistenciaRegistroDTO) => (
              <span className="font-mono tabular-nums text-xs bg-muted px-2 py-1 rounded">
                {r.puesto_etiqueta}
              </span>
            )}
            style={{ width: '7rem' }}
          />
          <Column header="Estado" body={renderStatus} style={{ width: '9.5rem' }} />
          <Column
            header="Ingreso"
            body={(r: AsistenciaRegistroDTO) => (
              <span className="tabular-nums text-muted-foreground">
                {r.registrado_en ? formatTime24(r.registrado_en) : '--:--'}
              </span>
            )}
            style={{ width: '5.5rem' }}
          />
          <Column
            header="Acción"
            body={renderActions}
            align="right"
            frozen
            alignFrozen="right"
            style={{ width: '7.5rem' }}
          />
        </DataTable>
      )}
    </Card>
  );
}
