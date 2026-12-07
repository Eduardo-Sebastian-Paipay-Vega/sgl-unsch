'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-009 · CMP-003 GeneralAndTopologyPanel (RF-015, RF-064, RF-074).
 * Datos generales + especificaciones técnicas JSONB como lista clave-valor (`Divider`),
 * atributos sensibles (IP/MAC) y notas internas solo para ADMIN / RESPONSABLE_LAB, y
 * bloque "Componentes / Topología" (Release 2/3).
 */
import React from 'react';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Divider } from 'primereact/divider';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { Tag } from 'primereact/tag';
import { Tooltip } from 'primereact/tooltip';
import type { ActivoDetalleDTO, AtributoEsquemaDTO, EsquemaAtributosDTO } from '../../adapters/assets.adapter';
import type { ResourceState } from './useLazyResource';

/** Respaldo si el esquema no carga: claves de red se tratan como sensibles. */
const SENSIBLE_RX = /(^|_)(ip|mac)(_|$)/i;

function humanizar(clave: string): string {
  const s = clave.replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

interface SpecRow {
  clave: string;
  etiqueta: string;
  valor: string;
  sensible: boolean;
}

function buildRows(activo: ActivoDetalleDTO, esquema: EsquemaAtributosDTO | undefined): SpecRow[] {
  const porClave = new Map<string, AtributoEsquemaDTO>((esquema?.atributos ?? []).map((a) => [a.clave, a]));
  return Object.entries(activo.especificaciones_tecnicas ?? {})
    .filter(([, v]) => v !== null && v !== '')
    .map(([clave, v]) => {
      const attr = porClave.get(clave);
      const valor = `${v}${attr?.unidad ? ` ${attr.unidad}` : ''}`;
      return {
        clave,
        etiqueta: attr?.etiqueta ?? humanizar(clave),
        valor,
        sensible: attr ? !!attr.sensible : SENSIBLE_RX.test(clave)
      };
    });
}

function KeyValueList({ rows, idPrefix }: { rows: { label: string; value: React.ReactNode; mono?: boolean }[]; idPrefix: string }) {
  return (
    <dl className="flex flex-col">
      {rows.map((r, i) => (
        <React.Fragment key={`${idPrefix}-${r.label}`}>
          {i > 0 && <Divider className="my-2" />}
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-[minmax(8rem,40%)_1fr] sm:gap-4">
            <dt className="text-sm text-muted-foreground">{r.label}</dt>
            <dd className={`min-w-0 text-sm text-foreground ${r.mono ? 'font-mono tabular-nums' : ''}`}>{r.value}</dd>
          </div>
        </React.Fragment>
      ))}
    </dl>
  );
}

export interface GeneralAndTopologyPanelProps {
  activo: ActivoDetalleDTO;
  esquema: ResourceState<EsquemaAtributosDTO>;
  onRetryEsquema: () => void;
  canSeeRestricted: boolean;
}

export function GeneralAndTopologyPanel({ activo, esquema, onRetryEsquema, canSeeRestricted }: GeneralAndTopologyPanelProps) {
  const esquemaLoading = esquema.status === 'loading' || esquema.status === 'idle';
  const allRows = buildRows(activo, esquema.data);
  const visibles = allRows.filter((r) => canSeeRestricted || !r.sensible);
  const ocultos = allRows.length - visibles.length;

  const generales = [
    { label: 'Código institucional', value: activo.codigo_institucional, mono: true },
    { label: 'Código patrimonial SBN', value: activo.codigo_patrimonial_sbn ?? '—', mono: true },
    { label: 'Categoría', value: activo.categoria_nombre },
    { label: 'Marca', value: activo.marca },
    { label: 'Modelo', value: activo.modelo },
    { label: 'Número de serie', value: activo.numero_serie ?? 'S/N', mono: true },
    { label: 'Tipo de laboratorio', value: activo.tipo_laboratorio },
    { label: 'Esquema técnico', value: `v${activo.esquema_version}`, mono: true }
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card title="Datos generales" className="shadow-sm" pt={{ title: { className: 'text-base' } }}>
        <KeyValueList rows={generales} idPrefix="gen" />
      </Card>

      <Card title="Especificaciones técnicas" className="shadow-sm" pt={{ title: { className: 'text-base' } }}>
        {esquemaLoading ? (
          <div className="flex flex-col gap-4" role="status" aria-busy="true">
            <span className="sr-only">Cargando especificaciones…</span>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex gap-4">
                <Skeleton width="35%" height="1rem" />
                <Skeleton width="50%" height="1rem" />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {esquema.status === 'error' && (
              <div className="flex flex-col items-start gap-2" role="alert">
                <Message
                  severity="warn"
                  className="w-full justify-start"
                  text="No se pudo cargar el esquema técnico; se muestran las claves sin formato."
                />
                <Button type="button" label="Reintentar" icon={primeIcon('pi pi-refresh')} text size="small" onClick={onRetryEsquema} />
              </div>
            )}
            {visibles.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin especificaciones técnicas registradas.</p>
            ) : (
              <>
                <Tooltip target=".spec-value-overflow" position="top" />
                <KeyValueList
                  idPrefix="spec"
                  rows={visibles.map((r) => ({
                    label: r.etiqueta,
                    mono: r.sensible,
                    value: (
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="spec-value-overflow truncate" data-pr-tooltip={r.valor}>
                          {r.valor}
                        </span>
                        {r.sensible && (
                          <Tag value="Sensible" severity="warning" icon={primeIcon('pi pi-eye-slash')} className="shrink-0 text-xs" />
                        )}
                      </span>
                    )
                  }))}
                />
              </>
            )}
            {ocultos > 0 && (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <PrimeIcon name="pi-lock" className="w-4 h-4" />
                {ocultos} {ocultos === 1 ? 'atributo sensible oculto' : 'atributos sensibles ocultos'} para tu rol (IP/MAC).
              </p>
            )}
          </div>
        )}
      </Card>

      {canSeeRestricted && (
        <Card title="Notas internas" className="shadow-sm" pt={{ title: { className: 'text-base' } }}>
          <p className="flex items-center gap-2 pb-2 text-xs text-muted-foreground">
            <PrimeIcon name="pi-lock" className="w-4 h-4" />
            Visible solo para Administración y Responsable de laboratorio.
          </p>
          <p className="whitespace-pre-line break-words text-sm text-foreground">
            {activo.notas_internas ?? 'Sin notas internas registradas.'}
          </p>
        </Card>
      )}

      <Card title="Componentes / Topología" className="shadow-sm" pt={{ title: { className: 'text-base' } }}>
        <Message
          severity="info"
          className="w-full justify-start"
          text="Disponible en Release 2/3 (RF-064, RF-074): componentes internos del equipo y su topología de red."
        />
      </Card>
    </div>
  );
}
