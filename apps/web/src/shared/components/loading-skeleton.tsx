'use client';

import React from 'react';
import { Skeleton } from 'primereact/skeleton';

interface LoadingSkeletonProps {
  rows?: number;
  height?: string;
  className?: string;
}

export function LoadingSkeleton({
  rows = 3,
  height = '2.5rem',
  className = ''
}: LoadingSkeletonProps) {
  return (
    <div className={`space-y-3 p-4 bg-white border border-slate-200 rounded-xl ${className}`}>
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton
          key={index}
          width="100%"
          height={height}
          borderRadius="8px"
          className="bg-slate-200/60"
        />
      ))}
    </div>
  );
}
