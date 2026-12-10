'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-010 · CMP-006 Conflict412ResolutionDialog — RF-039 (concurrencia optimista, If-Match).
 * Compara cada campo modificado: "Tu cambio" vs "Valor actual en servidor (v{n})" y ofrece:
 *  (a) Recargar versión actual y reaplicar mis cambios (queda dirty para revisar y guardar);
 *  (b) Descartar mis cambios (confirmDialog previo);
 *  (c) Seguir revisando (cierra sin perder nada).
 * Nunca hay pérdida silenciosa de datos.
 */
import { Button } from 'primereact/button';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { Dialog } from 'primereact/dialog';
import { Message } from 'primereact/message';
import { Tag } from 'primereact/tag';

export interface ConflictRow {
  campo: string;
  tuCambio: string;
  servidor: string;
  coincide: boolean;
}

interface Props {
  visible: boolean;
  serverVersion: number;
  rows: ConflictRow[];
  /** Campos que cambió otra persona y que tú no tocaste (se tomarán del servidor al reaplicar). */
  otrosCambios: string[];
  onReapply: () => void;
  onDiscard: () => void;
  onKeepReviewing: () => void;
}

function Celda({ value }: { value: string }) {
  return (
    <span className="block max-w-[14rem] truncate md:max-w-[16rem]" title={value}>
      {value}
    </span>
  );
}

export function Conflict412Dialog({ visible, serverVersion, rows, otrosCambios, onReapply, onDiscard, onKeepReviewing }: Props) {
  const footer = (
    <div className="flex flex-col gap-2 md:flex-row md:justify-end">
      <Button
        type="button"
        label="Seguir revisando"
        severity="secondary"
        text
        onClick={onKeepReviewing}
        className="min-h-11 w-full md:w-auto"
      />
      <Button
        type="button"
        label="Descartar mis cambios"
        icon={primeIcon('pi pi-trash')}
        severity="danger"
        outlined
        onClick={onDiscard}
        className="min-h-11 w-full md:w-auto"
      />
      <Button
        type="button"
        label="Recargar versión actual y reaplicar mis cambios"
        icon={primeIcon('pi pi-refresh')}
        onClick={onReapply}
        autoFocus
        className="min-h-11 w-full md:w-auto"
      />
    </div>
  );

  return (
    <Dialog
      visible={visible}
      onHide={onKeepReviewing}
      header="Conflicto de edición concurrente (412)"
      modal
      dismissableMask={false}
      closeOnEscape
      draggable={false}
      resizable={false}
      footer={footer}
      style={{ width: '760px' }}
      breakpoints={{ '768px': '95vw' }}
    >
      <div className="flex flex-col gap-4">
        <Message
          severity="warn"
          className="w-full justify-start"
          text={`Otra persona guardó este activo mientras lo editabas. La versión vigente en el servidor es v${serverVersion}. Tus cambios siguen en el formulario: elige cómo continuar.`}
        />
        <div className="overflow-x-auto">
          <DataTable
            value={rows}
            dataKey="campo"
            size="small"
            stripedRows
            emptyMessage="No hay campos modificados."
            aria-label="Comparación de tus cambios con la versión del servidor"
            tableStyle={{ minWidth: '36rem' }}
          >
            <Column field="campo" header="Campo" body={(r: ConflictRow) => <span className="font-medium">{r.campo}</span>} />
            <Column header="Tu cambio" body={(r: ConflictRow) => <Celda value={r.tuCambio} />} />
            <Column
              header={`Valor actual en servidor (v${serverVersion})`}
              body={(r: ConflictRow) => (
                <div className="flex flex-wrap items-center gap-2">
                  <Celda value={r.servidor} />
                  {r.coincide ? <Tag value="Coincide" severity="success" /> : <Tag value="Distinto" severity="warning" />}
                </div>
              )}
            />
          </DataTable>
        </div>
        {otrosCambios.length > 0 ? (
          <p className="text-sm text-muted-foreground">
            Además, en el servidor cambiaron campos que no editaste ({otrosCambios.join(', ')}); al reaplicar se conservarán los
            valores del servidor para ellos.
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
