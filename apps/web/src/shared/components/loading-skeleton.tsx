'use client';

import React from 'react';
import { SkeletonScreen } from '@/shared/system-states/SkeletonScreen';
import type { SkeletonVariant } from '@/shared/system-states/types';

export interface LoadingSkeletonProps {
  variant?: SkeletonVariant;
  rows?: number;
  className?: string;
}

export function LoadingSkeleton({
  variant = 'cards',
  rows = 3,
  className = ''
}: LoadingSkeletonProps) {
  return <SkeletonScreen variant={variant} rows={rows} className={className} />;
}
