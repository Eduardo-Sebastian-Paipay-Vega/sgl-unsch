'use client';

import React from 'react';
import { EmptyState as SystemEmptyState } from '@/shared/system-states/EmptyState';
import type { EmptyStateVariant } from '@/shared/system-states/types';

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
  icon?: React.ReactNode;
}

export function EmptyState({
  variant = 'first-use',
  entityName,
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
  secondaryActionLabel,
  onSecondaryAction,
  secondaryActionHref
}: EmptyStateProps) {
  return (
    <SystemEmptyState
      variant={variant}
      entityName={entityName}
      title={title}
      description={description}
      actionLabel={actionLabel}
      onAction={onAction}
      actionHref={actionHref}
      secondaryActionLabel={secondaryActionLabel}
      onSecondaryAction={onSecondaryAction}
      secondaryActionHref={secondaryActionHref}
    />
  );
}
