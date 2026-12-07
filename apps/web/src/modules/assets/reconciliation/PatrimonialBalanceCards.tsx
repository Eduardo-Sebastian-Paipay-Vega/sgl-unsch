'use client';

/**
 * CMP-003 · PatrimonialBalanceCards (SCR-012 · RF-069).
 * 4 KPIs Bento: Total registrados, Verificados físicamente (ProgressBar %),
 * Faltantes y Sobrantes/Desubicados (invertTrendColors: >0 ⇒ tono de peligro),
 * más el estado del acta (BORRADOR / SUSCRITA) con icono + texto.
 */
import React from 'react';
import { Boxes, ClipboardCheck, MapPinOff, PackageX } from 'lucide-react';
import { KpiCard } from '../ops-shared/components';
import type { ConciliacionDTO } from '../adapters/assets-ops.types';
import { ActaEstadoTag } from './reconciliation-visual';

const ICON = 'h-5 w-5';
const nf = new Intl.NumberFormat('es-PE');

export function PatrimonialBalanceCards({ conciliacion }: { conciliacion: ConciliacionDTO }) {
  const r = conciliacion.resultado;
  const porcentaje = r.total_registrados > 0 ? (r.verificados / r.total_registrados) * 100 : 0;
  const porcentajeTxt = porcentaje.toLocaleString('es-PE', { maximumFractionDigits: 1 });
  const sobrantesDesubicados = r.sobrantes + r.desubicados;

  return (
    <section aria-label="Balance patrimonial físico vs. contable" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
        <span className="font-medium">Acta del ejercicio {conciliacion.ejercicio_fiscal}:</span>
        <ActaEstadoTag estado={conciliacion.estado} />
        {r.pendientes_regularizar > 0 && conciliacion.estado === 'BORRADOR' ? (
          <span className="tabular-nums text-gray-600">· {nf.format(r.pendientes_regularizar)} discrepancias por regularizar</span>
        ) : null}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total registrados"
          value={nf.format(r.total_registrados)}
          hint="Bienes en el registro contable del ámbito"
          tone="brand"
          icon={<Boxes className={ICON} />}
        />
        <KpiCard
          label="Verificados físicamente"
          value={nf.format(r.verificados)}
          hint={<span className="tabular-nums">{porcentajeTxt} % del total registrado</span>}
          tone="success"
          icon={<ClipboardCheck className={ICON} />}
          progress={porcentaje}
          progressLabel={`Avance de verificación física: ${porcentajeTxt} %`}
        />
        <KpiCard
          label="Faltantes"
          value={nf.format(r.faltantes)}
          hint={r.faltantes > 0 ? 'Registrados no hallados en el conteo' : 'Sin faltantes'}
          tone={r.faltantes > 0 ? 'danger' : 'neutral'}
          icon={<PackageX className={ICON} />}
        />
        <KpiCard
          label="Sobrantes / Desubicados"
          value={nf.format(sobrantesDesubicados)}
          hint={
            <span className="tabular-nums">
              {nf.format(r.sobrantes)} sobrantes · {nf.format(r.desubicados)} desubicados
            </span>
          }
          tone={sobrantesDesubicados > 0 ? 'danger' : 'neutral'}
          icon={<MapPinOff className={ICON} />}
        />
      </div>
    </section>
  );
}
