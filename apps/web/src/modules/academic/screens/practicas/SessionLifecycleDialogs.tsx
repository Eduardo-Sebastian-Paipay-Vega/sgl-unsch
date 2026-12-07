'use client';

import React, { useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { AcademicField } from '../../components/AcademicCommon';
import type { PuestoTrabajoDTO } from '../../adapters/academic.adapter';

export function StartSessionDialog({
  visible,
  loading,
  onHide,
  onConfirm
}: {
  visible: boolean;
  loading: boolean;
  onHide: () => void;
  onConfirm: (payload: {
    temaPractica: string;
    guiaPracticaCodigo: string;
  }) => Promise<void>;
}) {
  const [tema, setTema] = useState('');
  const [guia, setGuia] = useState('');
  const [error, setError] = useState<string | undefined>();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tema.trim().length < 5) {
      setError('Ingresa el tema de la práctica (mínimo 5 caracteres).');
      return;
    }
    setError(undefined);
    await onConfirm({ temaPractica: tema, guiaPracticaCodigo: guia });
    setTema('');
    setGuia('');
    onHide();
  };

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      header="Iniciar Sesión de Práctica"
      dismissableMask={false}
      modal
      className="w-[95vw] max-w-[480px]"
      footer={
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            label="Cancelar"
            outlined
            disabled={loading}
            onClick={onHide}
            className="min-h-[44px]"
          />
          <Button
            type="submit"
            form="start-session-form"
            label="Abrir Sesión"
            loading={loading}
            className="min-h-[44px]"
          />
        </div>
      }
    >
      <form
        id="start-session-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 pt-1"
      >
        <AcademicField
          id="start-tema"
          label="Tema de la práctica"
          required
          error={error}
        >
          <InputText
            id="start-tema"
            value={tema}
            onChange={(e) => {
              setTema(e.target.value);
              if (error && e.target.value.trim().length >= 5) setError(undefined);
            }}
            placeholder="Ej. Práctica 08: Pruebas de integración"
            className="w-full min-h-[44px] text-base md:text-sm"
          />
        </AcademicField>

        <AcademicField id="start-guia" label="Código de guía de práctica">
          <InputText
            id="start-guia"
            value={guia}
            onChange={(e) => setGuia(e.target.value)}
            placeholder="Ej. GUIA-IS488-08"
            className="w-full min-h-[44px] text-base md:text-sm"
          />
        </AcademicField>
      </form>
    </Dialog>
  );
}

export function CloseSessionDialog({
  visible,
  loading,
  onHide,
  onConfirm
}: {
  visible: boolean;
  loading: boolean;
  onHide: () => void;
  onConfirm: (incidenciasObservadas: string) => Promise<void>;
}) {
  const [incidencias, setIncidencias] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm(incidencias);
    setIncidencias('');
    onHide();
  };

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      header="Cerrar Sesión e Inmovilizar Bitácora"
      dismissableMask={false}
      modal
      className="w-[95vw] max-w-[500px]"
      footer={
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            label="Cancelar"
            outlined
            disabled={loading}
            onClick={onHide}
            className="min-h-[44px]"
          />
          <Button
            type="submit"
            form="close-session-form"
            label="Confirmar Cierre Inmutable"
            severity="danger"
            loading={loading}
            className="min-h-[44px]"
          />
        </div>
      }
    >
      <form
        id="close-session-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 pt-1"
      >
        <Message
          severity="warn"
          text="Al cerrar la sesión se generará el hash SHA-256 de bitácora (RN-ACA-04). Ningún registro de asistencia o despacho podrá editarse después."
          className="w-full"
        />

        <AcademicField
          id="close-incidencias"
          label="Observaciones o incidencias de cierre"
        >
          <InputTextarea
            id="close-incidencias"
            value={incidencias}
            rows={3}
            onChange={(e) => setIncidencias(e.target.value)}
            placeholder="Sin novedades o detallar equipos con fallas..."
            className="w-full text-base md:text-sm"
          />
        </AcademicField>
      </form>
    </Dialog>
  );
}

export function AssignSeatDialog({
  seat,
  loading,
  onHide,
  onConfirm
}: {
  seat: PuestoTrabajoDTO | null;
  loading: boolean;
  onHide: () => void;
  onConfirm: (payload: {
    codigoEstudiante: string;
    nombreEstudiante: string;
  }) => Promise<void>;
}) {
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | undefined>();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6,10}$/.test(codigo.trim())) {
      setError('Ingresa un código universitario válido (6 a 10 dígitos).');
      return;
    }
    if (nombre.trim().length < 5) {
      setError('Ingresa los apellidos y nombres del estudiante.');
      return;
    }
    setError(undefined);
    await onConfirm({
      codigoEstudiante: codigo.trim(),
      nombreEstudiante: nombre.trim()
    });
    setCodigo('');
    setNombre('');
    onHide();
  };

  return (
    <Dialog
      visible={Boolean(seat)}
      onHide={onHide}
      header={seat ? `Asignar Puesto ${seat.etiqueta}` : 'Asignar Puesto'}
      dismissableMask={false}
      modal
      className="w-[95vw] max-w-[440px]"
      footer={
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            label="Cancelar"
            outlined
            disabled={loading}
            onClick={onHide}
            className="min-h-[44px]"
          />
          <Button
            type="submit"
            form="assign-seat-form"
            label="Asignar Puesto"
            loading={loading}
            className="min-h-[44px]"
          />
        </div>
      }
    >
      <form
        id="assign-seat-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 pt-1"
      >
        <AcademicField id="assign-code" label="Código de estudiante" required error={error}>
          <InputText
            id="assign-code"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Ej. 20230145"
            className="w-full min-h-[44px] text-base md:text-sm tabular-nums"
          />
        </AcademicField>

        <AcademicField id="assign-name" label="Apellidos y nombres" required>
          <InputText
            id="assign-name"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Quispe Huamán, Ana Lucía"
            className="w-full min-h-[44px] text-base md:text-sm"
          />
        </AcademicField>
      </form>
    </Dialog>
  );
}
