'use client';

import React, { useMemo, useState } from 'react';
import { Card } from 'primereact/card';
import { Tag } from 'primereact/tag';
import { Badge } from 'primereact/badge';
import { Button } from 'primereact/button';
import { CheckCircle2, XCircle, Wrench, Ban, ChevronDown, ChevronUp } from 'lucide-react';
import type {
  LabWorkstationNodeDTO,
  WorkstationVisualState
} from '@/modules/analytics/adapters/iot-map.adapter';

export interface MapLegendCardProps {
  puestos: LabWorkstationNodeDTO[];
}

interface LegendItem {
  state: WorkstationVisualState;
  label: string;
  severity: 'success' | 'danger' | 'warning' | 'secondary';
  icon: React.ReactNode;
}

const LEGEND_ITEMS: LegendItem[] = [
  {
    state: 'OPERATIVO',
    label: 'Operativo',
    severity: 'success',
    icon: <CheckCircle2 className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  },
  {
    state: 'EN_FALLA',
    label: 'En Falla',
    severity: 'danger',
    icon: <XCircle className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  },
  {
    state: 'EN_MANTENIMIENTO',
    label: 'Mantenimiento',
    severity: 'warning',
    icon: <Wrench className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  },
  {
    state: 'INHABILITADO',
    label: 'Inhabilitado',
    severity: 'secondary',
    icon: <Ban className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
  }
];

export function MapLegendCard({ puestos }: MapLegendCardProps) {
  const [collapsed, setCollapsed] = useState<boolean>(false);

  const counts = useMemo(() => {
    const map: Record<WorkstationVisualState, number> = {
      OPERATIVO: 0,
      EN_FALLA: 0,
      EN_MANTENIMIENTO: 0,
      INHABILITADO: 0
    };
    for (const p of puestos) {
      map[p.estadoVisual] += 1;
    }
    return map;
  }, [puestos]);

  return (
    <Card className="border border-border shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-foreground">Leyenda de Estados del Plano</h2>
          <Badge value={puestos.length} className="bg-brand-primary text-primary-foreground tabular-nums" />
        </div>
        <Button
          type="button"
          text
          size="small"
          onClick={() => setCollapsed((c) => !c)}
          icon={
            collapsed ? (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            )
          }
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expandir leyenda de estados' : 'Colapsar leyenda de estados'}
          className="md:hidden min-h-[44px] min-w-[44px]"
        />
      </div>

      {!collapsed && (
        <div
          className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3"
          role="list"
          aria-label="Conteo de puestos por estado"
        >
          {LEGEND_ITEMS.map((item) => (
            <div
              key={item.state}
              role="listitem"
              className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-muted/30"
            >
              <Tag
                severity={item.severity}
                value={
                  <span className="inline-flex items-center text-xs font-semibold">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                }
              />
              <span className="text-sm font-extrabold text-foreground tabular-nums">
                {counts[item.state]}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
