'use client';
import { PrimeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-010 · CMP-002 ImmutableIdentitySection — RF-009 (RN-ACT-08).
 * `codigo_institucional` e `id` en solo lectura con candado y Tooltip; nunca viajan en el PATCH.
 */
import { InputText } from 'primereact/inputtext';
import { Tooltip } from 'primereact/tooltip';
import { GRID_2, INPUT_CLASS, SectionCard } from '../asset-form';

const LOCK_TIP = 'Identidad inmutable (RN-ACT-08)';

function ReadOnlyField({ id, label, value, mono = true }: { id: string; label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="p-inputgroup">
        <InputText
          id={id}
          value={value}
          readOnly
          aria-readonly="true"
          aria-describedby="asset-identidad-help"
          title={value}
          className={`${INPUT_CLASS} truncate bg-muted text-muted-foreground ${mono ? 'font-mono' : ''}`}
        />
        <span
          className="p-inputgroup-addon asset-lock min-h-11 min-w-11"
          tabIndex={0}
          role="img"
          aria-label={LOCK_TIP}
          data-pr-tooltip={LOCK_TIP}
          data-pr-position="top"
        >
          <PrimeIcon name="pi-lock" className="w-4 h-4" />
        </span>
      </div>
    </div>
  );
}

export function ImmutableIdentitySection({ id, codigo }: { id: string; codigo: string }) {
  return (
    <SectionCard id="asset-identidad" title="Identidad patrimonial" subtitle="Datos de identidad que no pueden modificarse.">
      <Tooltip target=".asset-lock" event="both" />
      <div className={GRID_2}>
        <ReadOnlyField id="asset-codigo-ro" label="Código institucional" value={codigo} />
        <ReadOnlyField id="asset-uuid-ro" label="Identificador (UUID v4)" value={id} />
      </div>
      <small id="asset-identidad-help" className="text-sm text-muted-foreground">
        El código institucional y el UUID son inmutables (RN-ACT-08); el servidor rechaza cualquier intento de cambiarlos.
      </small>
    </SectionCard>
  );
}
