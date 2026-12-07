'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-009 · CMP-004 ThreeAxisStatePanel (RF-014).
 * Panel de los 3 ejes independientes (modelos-estado.md §1): cada eje en su Card con
 * Tag + descripción. Solo `condicion_tecnica` admite un cambio manual desde la ficha
 * (transiciones de `TRANSICIONES_MANUALES`, roles de edición). Disponibilidad y
 * situación patrimonial cambian por sus flujos (préstamo RF-048, traslado RF-042,
 * baja RF-043). DE_BAJA deshabilita todo (INV-ACT-01).
 */
import React from 'react';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Message } from 'primereact/message';
import type { ActivoDetalleDTO, EjeEstado } from '../../adapters/assets.adapter';
import { AssetStateTag } from '../../components/AssetStateTags';
import { EJE_LABEL, TRANSICIONES_MANUALES } from '../../lib/asset-state';

const DESCRIPCION: Record<string, string> = {
  OPERATIVO: 'El equipo funciona y puede usarse en prácticas.',
  EN_FALLA: 'Tiene una incidencia registrada pendiente de solución (RF-018).',
  EN_MANTENIMIENTO: 'Está en mantenimiento preventivo en curso (RF-050).',
  DISPONIBLE: 'Puede usarse, prestarse o trasladarse.',
  PRESTADO: 'Está en préstamo; el préstamo no altera su condición técnica (INV-ACT-02).',
  EN_TRASLADO: 'Tiene una solicitud de traslado entre laboratorios en curso.',
  ACTIVO: 'Sigue dado de alta en el patrimonio institucional.',
  BAJA_EN_TRAMITE: 'Tiene una solicitud de baja patrimonial en evaluación.',
  DE_BAJA: 'Dado de baja: estado terminal. Conserva lectura e historial (INV-ACT-01).'
};

const PREGUNTA: Record<EjeEstado, string> = {
  condicion_tecnica: '¿Funciona?',
  disponibilidad: '¿Se puede usar o mover ahora?',
  situacion_patrimonial: '¿Sigue dado de alta?'
};

const FLUJO: Record<Exclude<EjeEstado, 'condicion_tecnica'>, string> = {
  disponibilidad: 'Cambia solo mediante préstamo (RF-048) o traslado (RF-042).',
  situacion_patrimonial: 'Cambia solo mediante el flujo de baja patrimonial (RF-043).'
};

export interface ThreeAxisStatePanelProps {
  activo: ActivoDetalleDTO;
  canEdit: boolean;
  onChangeCondicion: () => void;
}

export function ThreeAxisStatePanel({ activo, canEdit, onChangeCondicion }: ThreeAxisStatePanelProps) {
  const deBaja = activo.situacion_patrimonial === 'DE_BAJA';
  const destinos = TRANSICIONES_MANUALES.condicion_tecnica[activo.condicion_tecnica] ?? [];
  const ejes: EjeEstado[] = ['condicion_tecnica', 'disponibilidad', 'situacion_patrimonial'];

  return (
    <div className="flex flex-col gap-4">
      {deBaja && (
        <Message
          severity="warn"
          className="w-full justify-start"
          text="Activo DE_BAJA: no admite transiciones de estado (INV-ACT-01). Solo lectura e historial."
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {ejes.map((eje) => {
          const valor = activo[eje];
          return (
            <Card key={eje} className="shadow-sm" aria-labelledby={`eje-${eje}`}>
              <div className="flex h-full flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <h2 id={`eje-${eje}`} className="text-base font-semibold text-foreground">
                    {EJE_LABEL[eje]}
                  </h2>
                  <p className="text-xs text-muted-foreground">{PREGUNTA[eje]}</p>
                </div>
                <div>
                  <AssetStateTag eje={eje} valor={valor} />
                </div>
                <p className="text-sm text-foreground">{DESCRIPCION[valor] ?? '—'}</p>
                {eje === 'condicion_tecnica' ? (
                  canEdit && (
                    <div className="mt-auto flex flex-col items-start gap-2">
                      <Button
                        type="button"
                        label="Cambiar condición técnica"
                        icon={primeIcon('pi pi-sync')}
                        size="small"
                        disabled={deBaja || destinos.length === 0}
                        tooltip={
                          deBaja
                            ? 'DE_BAJA es terminal (INV-ACT-01).'
                            : destinos.length === 0
                              ? 'No hay transiciones manuales desde este estado.'
                              : undefined
                        }
                        tooltipOptions={{ showOnDisabled: true, position: 'bottom' }}
                        className="min-h-11 md:min-h-0"
                        onClick={onChangeCondicion}
                      />
                      {activo.condicion_tecnica === 'EN_FALLA' && !deBaja && (
                        <p className="text-xs text-muted-foreground">
                          Volver a Operativo exige que no queden incidencias ALTA/CRITICA abiertas (INV-ACT-04).
                        </p>
                      )}
                    </div>
                  )
                ) : (
                  <p className="mt-auto flex items-start gap-2 text-xs text-muted-foreground">
                    <PrimeIcon name="pi-info-circle" className="w-4 h-4 pt-0.5" />
                    {FLUJO[eje]}
                  </p>
                )}
              </div>
            </Card>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Cada eje es independiente: cambiar uno no modifica los otros dos. Todo cambio incrementa la versión y deja un
        evento con actor, fecha, valores previos y motivo (INV-ACT-07).
      </p>
    </div>
  );
}
