'use client';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-009 · CMP-008 DetailStatesFeedback (RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074).
 * Skeleton 360° (cabecera + barra de pestañas + panel + resumen lateral), estados de
 * error de pantalla (404 / 403 / genérico con traceId) y estados locales por pestaña
 * (Skeleton, Error con Reintentar) que no rompen el resto de la ficha.
 */
import React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Message } from 'primereact/message';
import { Skeleton } from 'primereact/skeleton';
import { isAdapterError } from '../../adapters/adapter-core';

/** Skeleton de la carga inicial: replica la forma real para mantener CLS < 0.1. */
export function AssetDetailSkeleton() {
  return (
    <div className="flex flex-col gap-6" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Cargando la ficha del activo…</span>
      <Skeleton width="14rem" height="1rem" />
      <Card className="shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-2">
            <Skeleton width="16rem" height="2rem" />
            <Skeleton width="20rem" height="1rem" className="max-w-full" />
            <Skeleton width="12rem" height="1rem" />
            <div className="flex flex-wrap gap-2 pt-2">
              <Skeleton width="11rem" height="1.75rem" />
              <Skeleton width="10rem" height="1.75rem" />
              <Skeleton width="12rem" height="1.75rem" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton width="9rem" height="2.75rem" />
            <Skeleton width="8rem" height="2.75rem" />
          </div>
        </div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-4">
          <div className="flex gap-4 overflow-hidden border-b border-border pb-2">
            {['5rem', '7rem', '6rem', '6rem', '8rem', '6rem'].map((w, i) => (
              <Skeleton key={i} width={w} height="1.5rem" className="shrink-0" />
            ))}
          </div>
          <TabPanelSkeleton />
        </div>
        <Card className="shadow-sm">
          <div className="flex flex-col gap-4">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton width="6rem" height="0.75rem" />
                <Skeleton width="100%" height="1rem" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/** Skeleton interno de una pestaña diferida. */
export function TabPanelSkeleton({ rows = 5, label = 'Cargando…' }: { rows?: number; label?: string }) {
  return (
    <div className="flex flex-col gap-4 py-2" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton shape="circle" size="2rem" className="shrink-0" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton width="40%" height="0.875rem" />
            <Skeleton width="85%" height="0.875rem" />
          </div>
        </div>
      ))}
    </div>
  );
}

function errorInfo(error: unknown) {
  if (isAdapterError(error)) {
    return { status: error.status, message: error.message, traceId: error.traceId, code: error.code };
  }
  return { status: 0, message: 'Ocurrió un problema al procesar la solicitud.', traceId: undefined, code: undefined };
}

/** Error local de pestaña: Message con código HTTP + traceId + Reintentar. */
export function TabErrorMessage({
  error,
  onRetry,
  what
}: {
  error: unknown;
  onRetry: () => void;
  what: string;
}) {
  const info = errorInfo(error);
  return (
    <div role="alert" className="flex flex-col items-start gap-4 py-2">
      <Message
        severity="error"
        className="w-full justify-start"
        content={
          <div className="flex flex-col gap-1 text-sm">
            <span className="font-semibold">
              No se pudo cargar {what} {info.status ? `(HTTP ${info.status})` : '(sin conexión)'}
            </span>
            <span>{info.message}</span>
            {info.traceId && (
              <span className="font-mono text-xs tabular-nums text-muted-foreground">traceId: {info.traceId}</span>
            )}
          </div>
        }
      />
      <Button
        type="button"
        label="Reintentar"
        icon={primeIcon('pi pi-refresh')}
        outlined
        size="small"
        className="min-h-11 md:min-h-0"
        onClick={onRetry}
      />
    </div>
  );
}

/** Estado de pantalla completa: 404 / 403 / error genérico. */
export function AssetScreenError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const router = useRouter();
  const info = errorInfo(error);
  const notFound = info.status === 404;
  const forbidden = info.status === 403;
  const title = notFound
    ? 'Activo no encontrado'
    : forbidden
      ? 'Activo fuera de tu ámbito'
      : info.status === 0
        ? 'Sin conexión con el servidor'
        : 'No se pudo cargar la ficha del activo';
  const description = notFound
    ? 'El activo solicitado no existe o fue retirado del inventario (404 ASSET_NOT_FOUND).'
    : forbidden
      ? 'El activo pertenece a un laboratorio fuera del ámbito territorial de tu rol institucional (403).'
      : info.message;

  return (
    <div className="flex flex-col gap-6" role="alert" aria-live="polite">
      <Card className="shadow-sm">
        <div className="flex flex-col items-start gap-4">
          <PrimeIcon
            name={notFound ? 'search' : forbidden ? 'lock' : 'exclamation-circle'}
            className={`w-8 h-8 ${
              notFound || forbidden ? 'text-muted-foreground' : 'text-destructive'
            }`}
          />
          <h1 className="text-xl font-semibold text-foreground">{title}</h1>
          <Message
            severity={notFound ? 'warn' : forbidden ? 'warn' : 'error'}
            className="w-full justify-start"
            content={
              <div className="flex flex-col gap-1 text-sm">
                <span>{description}</span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {info.status ? `HTTP ${info.status}` : 'NETWORK'}
                  {info.code ? ` · ${info.code}` : ''}
                  {info.traceId ? ` · traceId: ${info.traceId}` : ''}
                </span>
              </div>
            }
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              label="Volver al inventario"
              icon={primeIcon('pi pi-arrow-left')}
              className="min-h-11 md:min-h-0"
              onClick={() => router.push('/activos')}
            />
            {!notFound && !forbidden && (
              <Button
                type="button"
                label="Reintentar"
                icon={primeIcon('pi pi-refresh')}
                outlined
                className="min-h-11 md:min-h-0"
                onClick={onRetry}
              />
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
