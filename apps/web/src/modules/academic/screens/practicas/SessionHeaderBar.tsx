'use client';

import React, { useEffect, useState } from 'react';
import { Tag } from 'primereact/tag';
import { Badge } from 'primereact/badge';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import {
  Clock,
  Download,
  Lock,
  PackagePlus,
  Play,
  QrCode,
  Square
} from 'lucide-react';
import { PageHeader } from '@/shared/components/page-header';
import type {
  AcademicLabDTO,
  GrupoPracticaDTO,
  SesionPracticaDTO
} from '../../adapters/academic.adapter';

export interface SessionHeaderBarProps {
  lab: AcademicLabDTO | null;
  grupo: GrupoPracticaDTO | null;
  session: SesionPracticaDTO | null;
  actionLoading: boolean;
  onOpenStartDialog: () => void;
  onOpenCloseDialog: () => void;
  onOpenQrDialog: () => void;
  onOpenDispatchDialog: () => void;
  onExportAttendance: () => void;
}

function formatElapsed(abiertaEn: string, nowMs: number): string {
  const start = new Date(abiertaEn).getTime();
  if (Number.isNaN(start)) return '00:00:00';
  const diffSec = Math.max(0, Math.floor((nowMs - start) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export function SessionHeaderBar({
  lab,
  grupo,
  session,
  actionLoading,
  onOpenStartDialog,
  onOpenCloseDialog,
  onOpenQrDialog,
  onOpenDispatchDialog,
  onExportAttendance
}: SessionHeaderBarProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (session?.estado !== 'ABIERTA') return;
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [session?.estado]);

  const isClosed = session?.estado === 'CERRADA';
  const isOpen = session?.estado === 'ABIERTA';
  const presentCount =
    session?.asistencias_detalle.filter((a) => a.presente).length ?? 0;
  const totalCount = session?.asistencias_detalle.length ?? 0;

  const statusTag = isOpen
    ? { value: 'SESIÓN ABIERTA', severity: 'success' as const }
    : isClosed
      ? { value: 'SESIÓN CERRADA', severity: 'secondary' as const }
      : { value: 'SIN SESIÓN', severity: 'warning' as const };

  return (
    <PageHeader
      title={
        grupo
          ? `${grupo.codigo_asignatura} · ${grupo.nombre_asignatura}`
          : 'Gestión de Prácticas Académicas'
      }
      subtitle={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-muted-foreground">
          {lab && (
            <span>
              Sala: <strong className="text-foreground">{lab.codigo}</strong> — {lab.nombre}
            </span>
          )}
          {grupo && (
            <span>
              Grupo <strong className="text-foreground">{grupo.grupo_codigo}</strong> · {grupo.docente_responsable_nombre}
            </span>
          )}
          {isOpen && session && (
            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-foreground font-semibold">
              <Clock className="w-3.5 h-3.5 text-brand-primary" aria-hidden="true" />
              {formatElapsed(session.abierta_en, nowMs)}
            </span>
          )}
        </div>
      }
      badges={
        <>
          <Tag
            value={statusTag.value}
            severity={statusTag.severity}
            aria-live="polite"
          />
          {session && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-muted px-2.5 py-1 rounded-lg">
              <span>Asistentes</span>
              <Badge
                value={`${presentCount}/${totalCount}`}
                severity={presentCount > 0 ? 'success' : 'info'}
                className="tabular-nums"
              />
            </span>
          )}
        </>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {isOpen && (
            <>
              <Button
                type="button"
                label="Proyectar QR"
                outlined
                icon={<QrCode className="w-4 h-4 mr-1.5" aria-hidden="true" />}
                onClick={onOpenQrDialog}
                className="min-h-[40px]"
              />
              <Button
                type="button"
                label="Despachar Insumos"
                outlined
                icon={<PackagePlus className="w-4 h-4 mr-1.5" aria-hidden="true" />}
                onClick={onOpenDispatchDialog}
                className="min-h-[40px]"
              />
            </>
          )}

          {session && (
            <Button
              type="button"
              label="Exportar Asistencia"
              outlined
              icon={<Download className="w-4 h-4 mr-1.5" aria-hidden="true" />}
              onClick={onExportAttendance}
                className="min-h-[44px]"
              />
            )}

            {!isOpen && !isClosed && (
              <Button
                type="button"
                label="Iniciar Sesión"
                icon={<Play className="w-4 h-4 mr-1.5" aria-hidden="true" />}
                loading={actionLoading}
                disabled={!grupo || !lab}
                onClick={onOpenStartDialog}
                className="min-h-[44px] w-full sm:w-auto"
              />
            )}

            {isOpen && (
              <Button
                type="button"
                label="Cerrar Sesión"
                severity="danger"
                icon={<Square className="w-4 h-4 mr-1.5" aria-hidden="true" />}
                loading={actionLoading}
                onClick={onOpenCloseDialog}
                className="min-h-[40px] w-full sm:w-auto"
              />
            )}
          </div>
        }
      >
        {isClosed && session?.hash_bitacora && (
          <Message
            severity="info"
            className="w-full"
            content={
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-sm">
                <div className="flex items-center gap-2 font-semibold">
                  <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Bitácora inmutable (RN-ACA-04):</span>
                </div>
                <span className="font-mono text-xs break-all tabular-nums">
                  SHA-256: {session.hash_bitacora}
                </span>
              </div>
            }
          />
        )}
      </PageHeader>
  );
}
