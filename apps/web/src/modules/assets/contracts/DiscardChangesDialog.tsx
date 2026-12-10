'use client';

/**
 * Confirmación antes de cerrar un diálogo con cambios sin guardar
 * (Unsaved Changes Guard · UI-STD-001). Reutilizado por SCR-014 y SCR-016.
 */
import React from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';

export function DiscardChangesDialog({
  visible,
  onKeepEditing,
  onDiscard
}: {
  visible: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
}) {
  return (
    <Dialog
      visible={visible}
      onHide={onKeepEditing}
      header="¿Descartar los cambios?"
      modal
      dismissableMask={false}
      draggable={false}
      resizable={false}
      className="w-[95vw] max-w-[440px]"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
          <Button type="button" label="Seguir editando" text severity="secondary" onClick={onKeepEditing} autoFocus />
          <Button type="button" label="Descartar cambios" severity="danger" outlined onClick={onDiscard} />
        </div>
      }
    >
      <p className="text-sm text-gray-700">Hay datos sin guardar en el formulario. Si cierra ahora, se perderán.</p>
    </Dialog>
  );
}
