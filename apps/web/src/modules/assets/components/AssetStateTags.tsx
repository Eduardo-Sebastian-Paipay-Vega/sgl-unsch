'use client';

import React from 'react';
import { Tag } from 'primereact/tag';
import { primeIcon } from '@/shared/components/prime-icon';
import type { EjeEstado } from '../adapters/assets.types';
import { EJE_LABEL, visualDe } from '../lib/asset-state';

export interface AssetStateTagProps {
  eje: EjeEstado;
  valor: string;
  /** Muestra el nombre del eje antes del valor (vista detalle). */
  showAxis?: boolean;
  className?: string;
}

/** Un `Tag` por eje: icono + texto + severidad (nunca solo color). */
export function AssetStateTag({ eje, valor, showAxis = false, className = '' }: AssetStateTagProps) {
  const v = visualDe(eje, valor);
  return (
    <Tag
      severity={v.severity}
      icon={primeIcon(v.icon)}
      value={showAxis ? `${EJE_LABEL[eje]}: ${v.label}` : v.label}
      aria-label={`${EJE_LABEL[eje]}: ${v.label}`}
      className={`whitespace-nowrap text-xs font-semibold ${className}`.trim()}
    />
  );
}

export interface AssetStateTagsProps {
  condicion_tecnica: string;
  disponibilidad: string;
  situacion_patrimonial: string;
  showAxis?: boolean;
  className?: string;
}

/** Los 3 ejes independientes de modelos-estado.md §1, siempre en el mismo orden. */
export function AssetStateTags({
  condicion_tecnica,
  disponibilidad,
  situacion_patrimonial,
  showAxis = false,
  className = ''
}: AssetStateTagsProps) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`.trim()} role="group" aria-label="Estado del activo en sus tres ejes">
      <AssetStateTag eje="condicion_tecnica" valor={condicion_tecnica} showAxis={showAxis} />
      <AssetStateTag eje="disponibilidad" valor={disponibilidad} showAxis={showAxis} />
      <AssetStateTag eje="situacion_patrimonial" valor={situacion_patrimonial} showAxis={showAxis} />
    </div>
  );
}
