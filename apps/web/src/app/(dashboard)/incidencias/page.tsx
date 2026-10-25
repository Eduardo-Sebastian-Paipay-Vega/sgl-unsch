import React from 'react';
import { EmptyState } from '@/shared/components/empty-state';
import { AlertTriangle } from 'lucide-react';

export default function IncidenciasPage() {
  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-brand-secondary">
          Mesa de Ayuda Técnica y SST
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Módulo M3: Tickets de Soporte, Mantenimiento Preventivo/Correctivo y Bioseguridad (RF-018 a RF-032)
        </p>
      </header>

      <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
        <h2 className="text-sm font-bold text-slate-800 mb-2">
          Priorización de Averías y Protocolo Invariante CR-02
        </h2>
        <p className="text-xs text-slate-600">
          Toda orden de mantenimiento con resultado fallido bloquea automáticamente la reapertura como operativo y notifica de inmediato a la jefatura de soporte.
        </p>
      </div>

      <EmptyState
        title="Cola de Incidencias Vacía"
        description="No hay incidencias reportadas pendientes de atención técnica en este momento. Las alertas se sincronizarán mediante WebSockets en tiempo real."
        icon={<AlertTriangle className="w-8 h-8 stroke-[1.5]" />}
      />
    </div>
  );
}
