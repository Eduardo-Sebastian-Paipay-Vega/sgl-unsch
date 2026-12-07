'use client';

/**
 * CMP-006 · MefActSubscriptionDialog (SCR-012 · RF-069).
 * Suscripción del acta oficial MEF con confirmación activa: el botón solo se
 * habilita al escribir exactamente «SUSCRIBIR». Al suscribir, el adaptador
 * calcula `hash_acta` (SHA-256) y el acta queda inmutable (RN-PAT-02).
 * Una única Idempotency-Key por apertura del diálogo evita dobles actas.
 */
import React, { useEffect, useState } from 'react';
import { Message } from 'primereact/message';
import { createIdempotencyKey, describeError } from '../adapters/adapter-core';
import { assetsOpsAdapter } from '../adapters/assets-ops.adapter';
import type { ConciliacionDTO } from '../adapters/assets-ops.types';
import { TypedConfirmDialog } from '../ops-shared/components';

export const FRASE_SUSCRIPCION = 'SUSCRIBIR';

export interface MefActSubscriptionDialogProps {
  visible: boolean;
  onHide: () => void;
  conciliacion: ConciliacionDTO;
  ambitoLabel: string;
  onSubscribed: (c: ConciliacionDTO) => void;
}

const nf = new Intl.NumberFormat('es-PE');

export function MefActSubscriptionDialog({ visible, onHide, conciliacion, ambitoLabel, onSubscribed }: MefActSubscriptionDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<unknown>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  // Nueva Idempotency-Key en cada apertura; los reintentos de la misma apertura la reutilizan.
  useEffect(() => {
    if (visible) setIdempotencyKey(createIdempotencyKey());
  }, [visible]);
  const r = conciliacion.resultado;

  const confirm = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const result = await assetsOpsAdapter.suscribirActa(
        { ejercicio_fiscal: conciliacion.ejercicio_fiscal, laboratorio_id: conciliacion.laboratorio_id },
        idempotencyKey
      );
      onSubscribed(result);
    } catch (error) {
      setSubmitError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const err = submitError ? describeError(submitError) : null;

  return (
    <TypedConfirmDialog
      visible={visible}
      onHide={() => {
        setSubmitError(null);
        onHide();
      }}
      header="Suscribir acta de conciliación MEF"
      phrase={FRASE_SUSCRIPCION}
      confirmLabel="Suscribir acta"
      onConfirm={confirm}
      isSubmitting={isSubmitting}
      severity={undefined}
    >
      <p className="text-sm text-gray-700">
        Ejercicio <strong className="tabular-nums">{conciliacion.ejercicio_fiscal}</strong> · {ambitoLabel}
      </p>
      <dl className="grid grid-cols-2 gap-2 rounded-brand bg-accent-ivory p-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-gray-600">Registrados</dt>
          <dd className="font-semibold tabular-nums">{nf.format(r.total_registrados)}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-600">Verificados</dt>
          <dd className="font-semibold tabular-nums">{nf.format(r.verificados)}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-600">Faltantes</dt>
          <dd className="font-semibold tabular-nums">{nf.format(r.faltantes)}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-600">Sobr. / Desub.</dt>
          <dd className="font-semibold tabular-nums">{nf.format(r.sobrantes + r.desubicados)}</dd>
        </div>
      </dl>
      {r.pendientes_regularizar > 0 ? (
        <Message
          severity="warn"
          className="w-full justify-start"
          text={`Quedan ${nf.format(r.pendientes_regularizar)} discrepancias sin regularizar. Se registrarán tal como están en el acta.`}
        />
      ) : null}
      <Message
        severity="info"
        className="w-full justify-start"
        text="Al suscribir se genera el hash SHA-256 del acta y el registro queda inmutable (RN-PAT-02): no podrá editarse, eliminarse ni recibir nuevos conteos."
      />
      {err ? (
        <Message
          severity="error"
          className="w-full justify-start"
          text={`${err.summary}: ${err.detail}${err.traceId ? ` · correlationId ${err.traceId}` : ''}`}
        />
      ) : null}
    </TypedConfirmDialog>
  );
}
