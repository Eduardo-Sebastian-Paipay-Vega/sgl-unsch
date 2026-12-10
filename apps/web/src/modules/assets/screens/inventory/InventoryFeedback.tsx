'use client';
import { primeIcon } from '@/shared/components/prime-icon';

/**
 * SCR-007 · `/activos` · RF-016, RF-017 · CMP-005 InventoryStatesFeedback
 *  - `InventoryError`: `Message` con código HTTP, traceId y "Reintentar consulta"
 *    (los filtros se conservan: la consulta se repite tal cual).
 *  - `InventoryEmpty`: Empty dual — `no-results` (Limpiar filtros) vs `first-use`
 *    (+ Nuevo Activo solo si el rol puede crear).
 *  - `InventoryLiveRegion`: anuncio `aria-live="polite"` de resultados / errores.
 * El Skeleton de 10 filas vive en `AssetsTable` (modo `skeleton`) y el `Toast` en la pantalla.
 */
import React from 'react';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { EmptyState } from '@/shared/components/empty-state';
import { describeError, isAdapterError } from '../../adapters/adapter-core';

export function InventoryError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { summary, detail, traceId } = describeError(error);
  const status = isAdapterError(error) ? error.status : null;
  return (
    <div className="flex h-full items-start justify-center p-4 md:items-center">
      <Message
        severity="error"
        className="w-full max-w-xl justify-start"
        content={
          <div className="flex flex-col gap-2" role="alert">
            <p className="font-semibold">
              {status === 0 ? 'Sin conexión con el servidor' : 'No se pudo cargar el inventario'} · {summary}
            </p>
            <p className="text-sm">{detail}</p>
            {status === 403 && (
              <p className="text-sm">No tienes permisos para consultar activos fuera de tu ámbito.</p>
            )}
            {traceId && (
              <p className="text-xs">
                Código de rastreo: <span className="font-mono tabular-nums">{traceId}</span>
              </p>
            )}
            <div>
              <Button
                type="button"
                label="Reintentar consulta"
                icon={primeIcon('pi pi-refresh')}
                size="small"
                severity="danger"
                outlined
                onClick={onRetry}
                className="min-h-11 md:min-h-0"
              />
            </div>
          </div>
        }
      />
    </div>
  );
}

export function InventoryEmpty({
  filtered,
  canCreate,
  onClearFilters
}: {
  filtered: boolean;
  canCreate: boolean;
  onClearFilters: () => void;
}) {
  if (filtered) {
    return (
      <EmptyState
        variant="no-results"
        title="No se encontraron activos para los filtros aplicados"
        description="Ajusta la búsqueda o quita algún filtro para ver más resultados."
        actionLabel="Limpiar filtros"
        onAction={onClearFilters}
      />
    );
  }
  return (
    <EmptyState
      variant="first-use"
      title="Aún no hay activos registrados en tu ámbito"
      description={
        canCreate
          ? 'Registra el primer activo o impórtalos en lote desde una planilla.'
          : 'Cuando se registren activos en tus laboratorios aparecerán aquí.'
      }
      actionLabel={canCreate ? '+ Nuevo Activo' : undefined}
      actionHref={canCreate ? '/activos/nuevo' : undefined}
    />
  );
}

export function InventoryLiveRegion({ message }: { message: string }) {
  return (
    <div className="sr-only" aria-live="polite" aria-atomic="true">
      {message}
    </div>
  );
}
