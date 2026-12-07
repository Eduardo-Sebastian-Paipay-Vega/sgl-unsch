'use client';

import React from 'react';
import { Card } from 'primereact/card';
import { Skeleton } from 'primereact/skeleton';
import { Message } from 'primereact/message';
import { Radio } from 'lucide-react';
import { EmptyState } from '@/shared/components/empty-state';

export function TelemetryKnobsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando telemetría ambiental">
      <Skeleton width="100%" height="6.5rem" borderRadius="12px" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <Card key={idx} className="border border-border shadow-sm">
            <div className="flex flex-col items-center gap-3 py-2">
              <Skeleton width="60%" height="1rem" />
              <Skeleton shape="circle" size="6.75rem" />
              <Skeleton width="45%" height="1.5rem" borderRadius="999px" />
              <Skeleton width="70%" height="0.75rem" />
            </div>
          </Card>
        ))}
      </div>
      <Skeleton width="100%" height="18rem" borderRadius="12px" />
      <Skeleton width="100%" height="14rem" borderRadius="12px" />
    </div>
  );
}

export function TelemetryNoSensorsEmpty({ labName }: { labName?: string }) {
  return (
    <EmptyState
      variant="first-use"
      title="Esta sala no cuenta con sensores ambientales IoT registrados"
      description={
        labName
          ? `La sala "${labName}" aún no tiene gateways o sensores de temperatura, humedad o energía vinculados.`
          : 'Aún no existen sensores de telemetría ambiental vinculados a esta sala.'
      }
      icon={<Radio className="w-8 h-8 stroke-[1.5]" />}
    />
  );
}

export function CriticalThresholdBanner({
  temperaturaC,
  umbralMax,
  esSalaServidores
}: {
  temperaturaC: number;
  umbralMax: number;
  esSalaServidores: boolean;
}) {
  return (
    <div role="alert" aria-live="assertive">
      <Message
        severity="error"
        className="w-full justify-start"
        text={`Alerta Crítica Ambiental: Temperatura en ${temperaturaC} °C supera el umbral (${umbralMax} °C)${
          esSalaServidores ? ' en Sala de Servidores (> 24 °C)' : ''
        }.`}
      />
    </div>
  );
}
