'use client';

import React from 'react';
import { SystemStateLayout } from './SystemStateLayout';
import type { EmptyStateVariant, IllustrationKind } from './types';

export interface EmptyStateProps {
  variant?: EmptyStateVariant;
  entityName?: string;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  secondaryActionHref?: string;
}

const DEFAULTS: Record<
  EmptyStateVariant,
  {
    illustration: IllustrationKind;
    title: (entity: string) => string;
    description: (entity: string) => string;
    actionLabel: (entity: string) => string;
  }
> = {
  'first-use': {
    illustration: 'empty-first-use',
    title: (entity) => `Aún no tienes ${entity} registrados`,
    description: (entity) =>
      `Comienza creando el primer registro de ${entity} para activar este módulo.`,
    actionLabel: (entity) => `Crear primer ${entity}`
  },
  'no-results': {
    illustration: 'empty-no-results',
    title: () => 'No encontramos resultados para tus filtros actuales',
    description: () =>
      'Prueba ajustando los criterios de búsqueda o limpia los filtros activos para ver todos los registros.',
    actionLabel: () => 'Limpiar filtros'
  },
  'zero-inbox': {
    illustration: 'empty-zero-inbox',
    title: () => '¡Todo al día!',
    description: () =>
      'No tienes pendientes por revisar en este momento.',
    actionLabel: () => 'Ver historial'
  }
};

export function EmptyState({
  variant = 'first-use',
  entityName = 'registros',
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
  secondaryActionLabel,
  onSecondaryAction,
  secondaryActionHref
}: EmptyStateProps) {
  const preset = DEFAULTS[variant];
  const resolvedPrimaryLabel = actionLabel ?? preset.actionLabel(entityName);
  const hasPrimaryAction = Boolean(onAction || actionHref);
  const hasSecondaryAction = Boolean(
    secondaryActionLabel && (onSecondaryAction || secondaryActionHref)
  );

  return (
    <SystemStateLayout
      compact
      role="status"
      illustration={preset.illustration}
      title={title ?? preset.title(entityName)}
      description={description ?? preset.description(entityName)}
      primaryAction={
        hasPrimaryAction
          ? {
              label: resolvedPrimaryLabel,
              onClick: onAction,
              href: actionHref
            }
          : undefined
      }
      secondaryAction={
        hasSecondaryAction && secondaryActionLabel
          ? {
              label: secondaryActionLabel,
              onClick: onSecondaryAction,
              href: secondaryActionHref
            }
          : undefined
      }
    />
  );
}
