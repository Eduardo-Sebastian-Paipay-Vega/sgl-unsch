'use client';

import React from 'react';
import { SplitButton } from 'primereact/splitbutton';
import { ProgressBar } from 'primereact/progressbar';
import type { MenuItem } from 'primereact/menuitem';
import { Download, FileCheck2, FileSpreadsheet, FileText } from 'lucide-react';
import type {
  ReportExportFormat,
  ReportTemplateType
} from '@/modules/analytics/adapters/analytics.adapter';

export interface ExportSplitButtonBarProps {
  tipoReporte: ReportTemplateType | null;
  canExport: boolean;
  isExporting: boolean;
  exportProgress: number;
  onExport: (formato: ReportExportFormat) => void;
}

export function ExportSplitButtonBar({
  tipoReporte,
  canExport,
  isExporting,
  exportProgress,
  onExport
}: ExportSplitButtonBarProps) {
  const menuItems: MenuItem[] = [
    {
      label: 'Exportar CSV',
      icon: <FileText className="w-4 h-4 mr-2" aria-hidden="true" />,
      command: () => onExport('CSV')
    },
    {
      label: 'Exportar PDF foliado',
      icon: <FileCheck2 className="w-4 h-4 mr-2" aria-hidden="true" />,
      command: () => onExport('PDF')
    }
  ];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-brand bg-card border border-border shadow-sm">
      <div className="space-y-1 flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-brand-primary shrink-0" aria-hidden="true" />
          <span className="text-sm font-bold text-foreground">
            Exportación oficial foliada
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          {tipoReporte
            ? `Formato recomendado: XLSX institucional para ${tipoReporte}. También disponible en CSV y PDF foliado.`
            : 'Previsualiza una plantilla para habilitar la descarga del conjunto completo.'}
        </p>

        {isExporting && (
          <div className="pt-2 space-y-1" role="status" aria-live="polite">
            <div className="flex items-center justify-between text-xs font-medium text-brand-primary tabular-nums">
              <span>Compilando archivo oficial...</span>
              <span>{exportProgress}%</span>
            </div>
            <ProgressBar
              value={exportProgress}
              showValue={false}
              className="h-2"
            />
          </div>
        )}
      </div>

      <div className="w-full sm:w-auto shrink-0">
        <SplitButton
          label={isExporting ? 'Compilando...' : 'Exportar XLSX'}
          icon={<Download className="w-4 h-4 mr-1.5" aria-hidden="true" />}
          model={menuItems}
          onClick={() => onExport('XLSX')}
          disabled={!canExport || isExporting}
          loading={isExporting}
          className="w-full sm:w-auto min-h-[44px]"
          pt={{
            button: { root: { className: 'min-h-[44px]' } },
            menuButton: { root: { className: 'min-h-[44px]' } }
          }}
        />
      </div>
    </div>
  );
}
