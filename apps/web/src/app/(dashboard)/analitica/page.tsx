import React from 'react';
import { EmptyState } from '@/shared/components/empty-state';
import { BarChart3 } from 'lucide-react';

export default function AnaliticaPage() {
  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-brand-secondary">
          Analítica, Confiabilidad y Calidad Institucional
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Módulo M4: Dashboards Ejecutivos, MTBF/MTTR, Costo TCO y Dossier ICACIT/SUNEDU (RF-033 a RF-036)
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Disponibilidad Global</div>
          <div className="mt-2 text-2xl font-black text-emerald-700">98.5%</div>
          <div className="text-xs text-slate-400 mt-1">Semestre académico actual</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">MTBF Promedio</div>
          <div className="mt-2 text-2xl font-black text-brand-secondary">420 hrs</div>
          <div className="text-xs text-slate-400 mt-1">Tiempo medio entre averías</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">MTTR Promedio</div>
          <div className="mt-2 text-2xl font-black text-amber-600">3.2 hrs</div>
          <div className="text-xs text-slate-400 mt-1">Tiempo medio de reparación</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase">Dossier de Calidad</div>
          <div className="mt-2 text-2xl font-black text-amber-500">Listo</div>
          <div className="text-xs text-slate-400 mt-1">Evidencias foliadas para acreditación</div>
        </div>
      </div>

      <EmptyState
        title="Visualización de Gráficos Analíticos"
        description="Los gráficos de rendimiento histórico, distribución de fallas y proyecciones de TCO se enlazarán a los endpoints analíticos de la API."
        icon={<BarChart3 className="w-8 h-8 stroke-[1.5]" />}
      />
    </div>
  );
}
