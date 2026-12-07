'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Dialog } from 'primereact/dialog';
import { Message } from 'primereact/message';
import { Tooltip } from 'primereact/tooltip';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  ShieldCheck,
  ShieldAlert
} from 'lucide-react';
import { analyticsAdapter } from '@/modules/analytics/adapters/analytics.adapter';
import type { AccreditationEvidenceDTO } from '@/modules/analytics/adapters/analytics.adapter';

export interface EvidenceDataTableDialogProps {
  evidences: AccreditationEvidenceDTO[];
}

interface HashVerificationResult {
  valido: boolean;
  hashCalculado: string;
  verificadoEn: string;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('es-PE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function EvidenceDataTableDialog({ evidences }: EvidenceDataTableDialogProps) {
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifiedMap, setVerifiedMap] = useState<Record<string, HashVerificationResult>>({});
  const [previewItem, setPreviewItem] = useState<AccreditationEvidenceDTO | null>(null);

  const handleVerifyHash = async (ev: AccreditationEvidenceDTO) => {
    setVerifyingId(ev.id);
    try {
      const res = await analyticsAdapter.verifyEvidenceHash(
        ev.payloadCanonico,
        ev.hashSha256
      );
      setVerifiedMap((prev) => ({
        ...prev,
        [ev.id]: {
          valido: res.valido,
          hashCalculado: res.hashCalculado,
          verificadoEn: res.verificadoEn
        }
      }));
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="space-y-3">
      <Tooltip target=".evidence-cell-tooltip" position="top" />

      <DataTable
        value={evidences}
        size="small"
        stripedRows
        responsiveLayout="scroll"
        emptyMessage="No hay evidencias vinculadas a este criterio."
        className="text-sm"
      >
        <Column
          field="codigo"
          header="Código"
          style={{ minWidth: '130px' }}
          body={(row: AccreditationEvidenceDTO) => (
            <span className="font-semibold text-foreground tabular-nums">
              {row.codigo}
            </span>
          )}
        />
        <Column
          field="titulo"
          header="Evidencia"
          style={{ minWidth: '220px', maxWidth: '300px' }}
          body={(row: AccreditationEvidenceDTO) => (
            <span
              className="evidence-cell-tooltip block truncate text-foreground"
              data-pr-tooltip={row.titulo}
            >
              {row.titulo}
            </span>
          )}
        />
        <Column
          field="tipo"
          header="Tipo"
          style={{ minWidth: '130px' }}
          body={(row: AccreditationEvidenceDTO) => (
            <Tag severity="secondary" value={row.tipo} className="text-xs font-medium" />
          )}
        />
        <Column
          field="estado"
          header="Estado"
          style={{ minWidth: '130px' }}
          body={(row: AccreditationEvidenceDTO) =>
            row.estado === 'VERIFICADA' ? (
              <Tag
                severity="success"
                icon={<CheckCircle2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />}
                value="Verificada"
                className="text-xs font-semibold"
              />
            ) : (
              <Tag
                severity="warning"
                icon={<Clock className="w-3.5 h-3.5 mr-1" aria-hidden="true" />}
                value="Pendiente"
                className="text-xs font-semibold"
              />
            )
          }
        />
        <Column
          field="hashSha256"
          header="Hash SHA-256"
          style={{ minWidth: '190px' }}
          body={(row: AccreditationEvidenceDTO) => {
            const verification = verifiedMap[row.id];
            return (
              <div className="space-y-1">
                <span className="font-mono text-xs text-muted-foreground tabular-nums block">
                  {row.hashSha256.slice(0, 14)}…{row.hashSha256.slice(-6)}
                </span>
                {verification && (
                  <Tag
                    severity={verification.valido ? 'success' : 'danger'}
                    icon={
                      verification.valido ? (
                        <ShieldCheck className="w-3 h-3 mr-1" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="w-3 h-3 mr-1" aria-hidden="true" />
                      )
                    }
                    value={verification.valido ? 'Integridad OK' : 'Hash alterado'}
                    className="text-xs"
                  />
                )}
              </div>
            );
          }}
        />
        <Column
          header="Acciones"
          style={{ minWidth: '250px' }}
          body={(row: AccreditationEvidenceDTO) => (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                outlined
                size="small"
                label="Verificar Hash SHA-256"
                icon={<ShieldCheck className="w-3.5 h-3.5 mr-1" aria-hidden="true" />}
                loading={verifyingId === row.id}
                disabled={verifyingId === row.id}
                onClick={() => void handleVerifyHash(row)}
                className="min-h-[44px] text-xs"
                aria-label={`Verificar Hash SHA-256 de ${row.codigo}`}
              />
              <Button
                type="button"
                text
                size="small"
                label="Previsualizar"
                icon={<Eye className="w-3.5 h-3.5 mr-1" aria-hidden="true" />}
                onClick={() => setPreviewItem(row)}
                className="min-h-[44px] text-xs"
                aria-label={`Previsualizar evidencia ${row.codigo}`}
              />
            </div>
          )}
        />
      </DataTable>

      <Dialog
        visible={previewItem !== null}
        onHide={() => setPreviewItem(null)}
        header={previewItem ? `Vista Previa — ${previewItem.codigo}` : 'Vista Previa'}
        modal
        dismissableMask={false}
        closeOnEscape
        draggable={false}
        style={{ width: '92vw', maxWidth: '760px' }}
        footer={
          previewItem ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full">
              <Link
                href={previewItem.moduloOrigenRuta}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline min-h-[44px] px-2"
              >
                <span>Abrir módulo origen ({previewItem.moduloOrigenRuta})</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Button
                type="button"
                label="Cerrar"
                outlined
                onClick={() => setPreviewItem(null)}
                className="min-h-[44px]"
              />
            </div>
          ) : null
        }
      >
        {previewItem && (
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">{previewItem.titulo}</h3>
              <p className="text-xs text-muted-foreground tabular-nums">
                Generado el {formatDateTime(previewItem.fechaGeneracion)} · Tipo: {previewItem.tipo}
              </p>
            </div>

            {verifiedMap[previewItem.id] && (
              <Message
                severity={verifiedMap[previewItem.id].valido ? 'success' : 'error'}
                text={
                  verifiedMap[previewItem.id].valido
                    ? `Firma SHA-256 verificada el ${formatDateTime(verifiedMap[previewItem.id].verificadoEn)}.`
                    : 'El hash calculado no coincide con el hash almacenado.'
                }
                className="w-full"
              />
            )}

            <div className="p-3 rounded-lg bg-accent-ivory border border-border space-y-2">
              <div className="text-xs font-semibold text-foreground">
                Payload canónico foliado
              </div>
              <pre className="text-xs font-mono text-foreground whitespace-pre-wrap break-all">
                {previewItem.payloadCanonico}
              </pre>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border space-y-1">
              <div className="text-xs font-semibold text-foreground">
                Hash SHA-256 completo
              </div>
              <code className="text-xs font-mono text-muted-foreground break-all tabular-nums block">
                {previewItem.hashSha256}
              </code>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
