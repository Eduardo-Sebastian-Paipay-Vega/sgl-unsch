'use client';

import React from 'react';
import { Sidebar } from 'primereact/sidebar';
import { Tag } from 'primereact/tag';
import { ProgressBar } from 'primereact/progressbar';
import { Button } from 'primereact/button';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { formatDateTime24 } from '../../lib/hooks';
import type { ReadinessAuditDTO } from '../../adapters/academic.adapter';

export interface ReadinessAuditDrawerProps {
  visible: boolean;
  audit: ReadinessAuditDTO | null;
  loading: boolean;
  onHide: () => void;
  onRunAudit: () => Promise<void>;
}

export function ReadinessAuditDrawer({
  visible,
  audit,
  loading,
  onHide,
  onRunAudit
}: ReadinessAuditDrawerProps) {
  return (
    <Sidebar
      visible={visible}
      position="right"
      closeOnEscape
      ariaCloseLabel="Cerrar panel de preparación"
      onHide={onHide}
      className="w-full sm:w-[420px] lg:w-[480px]"
    >
      <div className="space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            Auditoría de Preparación (Readiness)
          </h2>
          {audit && (
            <p className="text-sm text-muted-foreground">
              {audit.laboratorio_codigo} — {audit.laboratorio_nombre}
            </p>
          )}
        </div>

        {audit && (
          <>
            <div className="bg-muted/60 border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">
                  Operatividad de Sala
                </span>
                <Tag
                  value={audit.apto ? 'APTA PARA PRÁCTICA' : 'CON OBSERVACIONES'}
                  severity={audit.apto ? 'success' : 'warning'}
                />
              </div>

              <ProgressBar
                value={audit.porcentaje_operatividad}
                showValue
                className="h-5 tabular-nums"
              />

              <div className="grid grid-cols-2 gap-3 text-xs text-muted-foreground pt-1">
                <div>
                  Puestos habilitados:{' '}
                  <strong className="text-foreground tabular-nums">
                    {audit.puestos_habilitados}/{audit.puestos_totales}
                  </strong>
                </div>
                <div>
                  Activos operativos:{' '}
                  <strong className="text-foreground tabular-nums">
                    {audit.activos_operativos}/{audit.activos_totales}
                  </strong>
                </div>
              </div>
              <p className="text-xs text-muted-foreground tabular-nums">
                Última verificación: {formatDateTime24(audit.auditado_en)}
              </p>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Checklist de verificación previa
              </h3>
              <ul className="space-y-2">
                {audit.checklist.map((item) => (
                  <li
                    key={item.id}
                    className="border border-border rounded-xl p-3 bg-card flex items-start gap-2.5"
                  >
                    {item.cumple ? (
                      <CheckCircle2
                        className="w-4 h-4 text-utility-success shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <ShieldAlert
                        className="w-4 h-4 text-utility-warning shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-foreground">
                        {item.criterio}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.detalle}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              type="button"
              label="Ejecutar Auditoría Ahora"
              loading={loading}
              onClick={() => void onRunAudit()}
              className="w-full min-h-[44px]"
            />
          </>
        )}
      </div>
    </Sidebar>
  );
}
