'use client';

/**
 * SCR-002 · `/qr/[codigo]` · RF-047 · CMP-002 PublicSpecsList (`Card` + `Divider`)
 * Lista clave-valor CERRADA (`<dl>`): código, categoría, marca, modelo, laboratorio y
 * pabellón/piso. Solo campos de `FichaPublicaActivoDTO`: nunca serie, SBN, custodio,
 * IP/MAC ni costos (RNF-SEG-05, RN-ACT-32..34). Overflow: `truncate` + `Tooltip`.
 */
import React from 'react';
import { Card } from 'primereact/card';
import { Divider } from 'primereact/divider';
import type { FichaPublicaActivoDTO } from '../../adapters/qr-public.adapter';
import { TruncatedText } from './qr-public.utils';

export function PublicSpecsList({ ficha }: { ficha: FichaPublicaActivoDTO }) {
  const filas: Array<{ key: string; label: string; value: string; mono?: boolean }> = [
    { key: 'codigo', label: 'Código institucional', value: ficha.codigo_institucional, mono: true },
    { key: 'categoria', label: 'Categoría', value: ficha.categoria_nombre },
    { key: 'marca', label: 'Marca', value: ficha.marca },
    { key: 'modelo', label: 'Modelo', value: ficha.modelo },
    { key: 'laboratorio', label: 'Laboratorio', value: ficha.nombre_lab },
    {
      key: 'ubicacion',
      label: 'Pabellón / piso',
      value: ficha.piso ? `${ficha.pabellon} · Piso ${ficha.piso}` : ficha.pabellon
    }
  ];

  return (
    <Card className="rounded-brand border border-border shadow-card">
      <h2 className="text-lg font-semibold text-foreground">Ficha pública del bien</h2>
      <Divider type="solid" className="my-2" />
      <dl className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        {filas.map((f) => (
          <div key={f.key} className="flex min-h-14 min-w-0 flex-col justify-center border-b border-border py-2">
            <dt className="text-sm text-muted-foreground">{f.label}</dt>
            <dd className={`min-w-0 text-base font-medium text-foreground ${f.mono ? 'font-mono' : ''}`}>
              <TruncatedText text={f.value || '—'} />
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
