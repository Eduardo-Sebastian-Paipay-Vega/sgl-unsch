'use client';
import { PrimeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-002 · `/qr/[codigo]` · RF-047 · CMP-001 PublicAssetBanner (`Card` + `Tag` + `Badge`)
 * Sello "Bien patrimonial verificado — {institución}", código institucional como H1
 * (`font-mono`, grande) y Tags de condición técnica + disponibilidad (y situación
 * patrimonial solo cuando es BAJA_EN_TRAMITE o DE_BAJA). Nunca solo color: icono + texto.
 */
import React from 'react';
import { Card } from 'primereact/card';
import { Badge } from 'primereact/badge';
import { useInstitution } from '@/shared/providers/institution-provider';
import { AssetStateTag } from '../../components/AssetStateTags';
import type { FichaPublicaActivoDTO } from '../../adapters/qr-public.adapter';

export function PublicAssetBanner({ ficha }: { ficha: FichaPublicaActivoDTO }) {
  const { config } = useInstitution();
  const situacion = ficha.situacion_patrimonial;

  return (
    <Card className="rounded-brand border border-border shadow-card">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-utility-success">
          <PrimeIcon name="pi-verified" className="w-4 h-4 text-base" />
          <span>Bien patrimonial verificado — {config.acronym}</span>
          <Badge value="QR" severity="success" className="ml-auto" aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Código institucional</p>
          <h1 className="break-all font-mono text-3xl font-bold leading-tight text-foreground md:text-4xl">
            {ficha.codigo_institucional}
          </h1>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap" role="group" aria-label="Estado público del bien">
          <AssetStateTag eje="condicion_tecnica" valor={ficha.condicion_tecnica} showAxis className="self-start text-sm" />
          <AssetStateTag eje="disponibilidad" valor={ficha.disponibilidad} showAxis className="self-start text-sm" />
          {situacion && situacion !== 'ACTIVO' && (
            <AssetStateTag eje="situacion_patrimonial" valor={situacion} showAxis className="self-start text-sm" />
          )}
        </div>
      </div>
    </Card>
  );
}
