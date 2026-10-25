import React from 'react';
import { EmptyState } from '@/shared/components/empty-state';
import { LayoutGrid } from 'lucide-react';

export default function LaboratoriosPage() {
  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-brand-secondary">
          Gestión de Laboratorios y Puestos de Trabajo
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Módulo M6: Prácticas Académicas, Layout 2D y Verificación de Lab Readiness (RF-054 a RF-063)
        </p>
      </header>

      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
        <h2 className="text-sm font-semibold text-emerald-900">
          Laboratorios Piloto Configurados:
        </h2>
        <ul className="mt-2 text-xs text-emerald-800 list-disc list-inside space-y-1">
          <li>LA-18: Laboratorio de Sistemas y Cómputo General (30 puestos)</li>
          <li>LA-30: Laboratorio de Redes y Comunicaciones (30 puestos)</li>
        </ul>
      </div>

      <EmptyState
        title="Visor 2D Interactivo de Sala"
        description="El mapa bidimensional de estaciones de cómputo y telemetría de operatividad se renderizará en esta sección mediante PrimeReact."
        icon={<LayoutGrid className="w-8 h-8 stroke-[1.5]" />}
      />
    </div>
  );
}
