'use client';

import React, { useEffect, useState } from 'react';
import { Sidebar } from 'primereact/sidebar';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Message } from 'primereact/message';
import { Check, Copy, Minus, Plus, ShieldAlert, ShieldCheck } from 'lucide-react';
import type {
  AuditChainVerificationDTO,
  AuditLogEntryDTO
} from '@/modules/integrity/adapters/integrity-audit.adapter';

export interface JsonDiffDrawerAndHashDialogProps {
  entry: AuditLogEntryDTO | null;
  drawerVisible: boolean;
  onCloseDrawer: () => void;
  verificationResult: AuditChainVerificationDTO | null;
  hashDialogVisible: boolean;
  onCloseHashDialog: () => void;
}

interface DiffLine {
  kind: 'added' | 'removed' | 'context';
  prefix: '+' | '-' | ' ';
  label: string;
  text: string;
}

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return isMobile;
}

function buildJsonDiffLines(
  antes: Record<string, unknown> | null,
  despues: Record<string, unknown> | null
): DiffLine[] {
  const keys = Array.from(
    new Set([
      ...Object.keys(antes ?? {}),
      ...Object.keys(despues ?? {})
    ])
  );

  if (keys.length === 0) {
    return [
      {
        kind: 'context',
        prefix: ' ',
        label: 'Sin cambios',
        text: 'No se registraron propiedades en detalles JSONB.'
      }
    ];
  }

  const lines: DiffLine[] = [];
  for (const key of keys) {
    const hasBefore = antes !== null && Object.prototype.hasOwnProperty.call(antes, key);
    const hasAfter = despues !== null && Object.prototype.hasOwnProperty.call(despues, key);
    const beforeVal = hasBefore ? JSON.stringify(antes[key]) : undefined;
    const afterVal = hasAfter ? JSON.stringify(despues[key]) : undefined;

    if (hasBefore && hasAfter && beforeVal === afterVal) {
      lines.push({
        kind: 'context',
        prefix: ' ',
        label: 'Sin cambio',
        text: `"${key}": ${afterVal}`
      });
      continue;
    }

    if (hasBefore) {
      lines.push({
        kind: 'removed',
        prefix: '-',
        label: 'Anterior',
        text: `"${key}": ${beforeVal}`
      });
    }

    if (hasAfter) {
      lines.push({
        kind: 'added',
        prefix: '+',
        label: 'Agregado',
        text: `"${key}": ${afterVal}`
      });
    }
  }
  return lines;
}

/**
 * CMP-004 — JsonDiffDrawer & HashDialog (SCR-031 /auditoria, RF-037).
 * - Sidebar derecho (fullScreen en <768px, closeOnEscape) con visor diff JSON
 *   que resalta líneas `+` Agregado y `-` Eliminado/Anterior mediante prefijos
 *   textuales, etiquetas e iconos (nunca solo color), más copia rápida de correlation_id.
 * - Dialog (dismissableMask={false}) para el resultado de verificación SHA-256.
 */
export function JsonDiffDrawerAndHashDialog({
  entry,
  drawerVisible,
  onCloseDrawer,
  verificationResult,
  hashDialogVisible,
  onCloseHashDialog
}: JsonDiffDrawerAndHashDialogProps) {
  const isMobile = useIsMobileViewport();
  const [copiedCorr, setCopiedCorr] = useState<boolean>(false);

  useEffect(() => {
    setCopiedCorr(false);
  }, [entry?.id]);

  const handleCopyCorrelation = async () => {
    if (!entry) return;
    try {
      await navigator.clipboard.writeText(entry.correlationId);
      setCopiedCorr(true);
      window.setTimeout(() => setCopiedCorr(false), 1800);
    } catch {
      setCopiedCorr(false);
    }
  };

  const diffLines = entry
    ? buildJsonDiffLines(entry.detalles.antes, entry.detalles.despues)
    : [];

  return (
    <>
      <Sidebar
        visible={drawerVisible}
        position="right"
        fullScreen={isMobile}
        closeOnEscape
        onHide={onCloseDrawer}
        style={isMobile ? undefined : { width: 'min(640px, 85vw)' }}
        header={
          entry ? (
            <div className="flex flex-col gap-1 pr-4">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Inspección Forense WORM · Secuencia #{entry.secuencia}
              </span>
              <span className="font-heading text-lg font-bold text-foreground">
                {entry.entidad} · {entry.entidadId}
              </span>
            </div>
          ) : (
            'Inspección Forense'
          )
        }
      >
        {entry && (
          <div className="space-y-5 pb-6">
            <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Correlation ID
                </span>
                <Button
                  type="button"
                  size="small"
                  outlined
                  label={copiedCorr ? 'Copiado' : 'Copiar ID'}
                  icon={
                    copiedCorr ? (
                      <Check className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                    )
                  }
                  onClick={handleCopyCorrelation}
                  className="min-h-[44px]"
                />
              </div>
              <p className="font-mono text-xs tabular-nums break-all text-foreground">
                {entry.correlationId}
              </p>

              <div className="grid grid-cols-1 gap-2 pt-2 border-t border-border sm:grid-cols-2 text-xs">
                <div>
                  <span className="text-muted-foreground block">Actor</span>
                  <span className="font-medium text-foreground">{entry.actorNombre}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">IP Origen</span>
                  <span className="font-mono tabular-nums text-foreground">
                    {entry.direccionIp}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-muted-foreground block">Agente de Usuario</span>
                  <span className="text-foreground break-words">{entry.agenteUsuario}</span>
                </div>
              </div>
            </div>

            {entry.detalles.motivo && (
              <Message
                severity="info"
                text={`Motivo registrado: ${entry.detalles.motivo}`}
                className="w-full justify-start"
              />
            )}

            <section aria-label="Comparación de payload JSONB antes y después" className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-sm font-bold text-foreground">
                  Diff de Detalles JSONB
                </h2>
                <div className="flex items-center gap-2">
                  <Tag
                    severity="danger"
                    value="- Eliminado / Anterior"
                    className="text-xs"
                  />
                  <Tag
                    severity="success"
                    value="+ Agregado"
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-border bg-card overflow-hidden">
                <ul className="divide-y divide-border font-mono text-xs" role="list">
                  {diffLines.map((line, index) => {
                    const rowClass =
                      line.kind === 'added'
                        ? 'bg-emerald-50 text-emerald-950 border-l-4 border-l-utility-success'
                        : line.kind === 'removed'
                        ? 'bg-rose-50 text-rose-950 border-l-4 border-l-utility-error'
                        : 'bg-card text-foreground border-l-4 border-l-transparent';

                    return (
                      <li
                        key={`${line.kind}-${index}`}
                        className={`flex items-start gap-2 px-3 py-2 ${rowClass}`}
                      >
                        <span
                          className="inline-flex items-center gap-1 shrink-0 font-bold select-none min-w-[5.5rem]"
                          aria-label={line.label}
                        >
                          {line.kind === 'added' && (
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {line.kind === 'removed' && (
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {line.prefix} {line.label}
                          </span>
                        </span>
                        <code className="break-all whitespace-pre-wrap">{line.text}</code>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>

            <section aria-label="Encadenamiento criptográfico del bloque" className="space-y-2">
              <h2 className="font-heading text-sm font-bold text-foreground">
                Encadenamiento SHA-256
              </h2>
              <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-2 font-mono text-xs tabular-nums">
                <div>
                  <span className="text-muted-foreground block">Hash Previo</span>
                  <span className="break-all text-foreground">{entry.hashPrevio}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Hash Actual</span>
                  <span className="break-all text-foreground">{entry.hashActual}</span>
                </div>
              </div>
            </section>
          </div>
        )}
      </Sidebar>

      <Dialog
        visible={hashDialogVisible}
        onHide={onCloseHashDialog}
        dismissableMask={false}
        modal
        style={{ width: isMobile ? '92vw' : '560px' }}
        header="Resultado de Verificación SHA-256"
        footer={
          <div className="flex justify-end">
            <Button
              type="button"
              label="Cerrar"
              onClick={onCloseHashDialog}
              className="min-h-[44px]"
            />
          </div>
        }
      >
        {verificationResult && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-4">
              {verificationResult.integra ? (
                <ShieldCheck
                  className="w-6 h-6 shrink-0 text-utility-success"
                  aria-hidden="true"
                />
              ) : (
                <ShieldAlert
                  className="w-6 h-6 shrink-0 text-utility-error"
                  aria-hidden="true"
                />
              )}
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Tag
                    severity={verificationResult.integra ? 'success' : 'danger'}
                    value={verificationResult.integra ? 'Cadena Íntegra' : 'Ruptura Detectada'}
                  />
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {verificationResult.bloquesVerificados} bloques verificados
                  </span>
                </div>
                <p className="text-sm text-foreground">{verificationResult.observacion}</p>
              </div>
            </div>

            <div className="space-y-2 font-mono text-xs tabular-nums">
              <div>
                <span className="text-muted-foreground block">Hash Cabeza (Último Bloque)</span>
                <span className="break-all text-foreground">
                  {verificationResult.hashCabeza}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Hash Génesis</span>
                <span className="break-all text-foreground">
                  {verificationResult.hashGenesis}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Verificado en</span>
                <span className="text-foreground">{verificationResult.verificadoEn}</span>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
