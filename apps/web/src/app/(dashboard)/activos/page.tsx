import React from 'react';
import { StatusBadge } from '@/shared/components/status-badge';
import { EmptyState } from '@/shared/components/empty-state';
import { AssetTechnicalCondition, AssetPatrimonialStatus } from '@sgl-unsch/contracts';
import { QrCode, Filter, Plus } from 'lucide-react';

export default function ActivosPage() {
  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-secondary">
            Inventario y Patrimonio de Laboratorios
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Módulo M2: Hardware, Códigos QR, Traslados y Conciliación MEF (RF-007 a RF-017)
          </p>
        </div>

        <div className="flex space-x-2">
          <button
            type="button"
            disabled
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg shadow-sm opacity-60 cursor-not-allowed"
          >
            <Filter className="w-3.5 h-3.5 mr-1.5" />
            Filtros
          </button>
          <button
            type="button"
            disabled
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold text-white bg-brand-primary rounded-lg shadow-sm opacity-60 cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Nuevo Activo
          </button>
        </div>
      </header>

      {/* Métricas con Semáforos Desacoplados */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">Condición</span>
            <StatusBadge status={AssetTechnicalCondition.OPERATIVO} size="small" />
          </div>
          <div className="text-2xl font-black text-emerald-700">--</div>
          <div className="text-xs text-slate-400 mt-1">Equipos en condición operativa</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">Mantenimiento</span>
            <StatusBadge status={AssetTechnicalCondition.EN_MANTENIMIENTO} size="small" />
          </div>
          <div className="text-2xl font-black text-amber-600">--</div>
          <div className="text-xs text-slate-400 mt-1">En orden de servicio técnico</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">Patrimonio</span>
            <StatusBadge status={AssetPatrimonialStatus.ACTIVO} size="small" />
          </div>
          <div className="text-2xl font-black text-brand-secondary">--</div>
          <div className="text-xs text-slate-400 mt-1">Con código QR institucional</div>
        </div>
      </div>

      {/* Convención de Estado Vacío Empresarial */}
      <EmptyState
        title="No se han cargado activos en esta vista"
        description="Los activos se sincronizarán mediante el endpoint GET /api/v1/assets o mediante la importación masiva de planillas MEF (RF-041)."
        icon={<QrCode className="w-8 h-8 stroke-[1.5]" />}
      />
    </div>
  );
}
