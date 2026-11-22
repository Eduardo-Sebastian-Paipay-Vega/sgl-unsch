'use client';

import React from 'react';
import { Skeleton } from 'primereact/skeleton';
import type { SkeletonVariant } from './types';

export interface SkeletonScreenProps {
  variant?: SkeletonVariant;
  rows?: number;
  className?: string;
}

export function SkeletonScreen({
  variant = 'cards',
  rows = 4,
  className = ''
}: SkeletonScreenProps) {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando contenido"
      className={`w-full ${className}`.trim()}
    >
      {variant === 'table' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
            <Skeleton width="12rem" height="2rem" borderRadius="8px" />
            <Skeleton width="8rem" height="2rem" borderRadius="8px" />
          </div>
          <div className="grid grid-cols-4 gap-3 pt-1">
            <Skeleton height="1.25rem" borderRadius="6px" />
            <Skeleton height="1.25rem" borderRadius="6px" />
            <Skeleton height="1.25rem" borderRadius="6px" />
            <Skeleton height="1.25rem" borderRadius="6px" />
          </div>
          {Array.from({ length: rows }).map((_, idx) => (
            <div key={idx} className="grid grid-cols-4 gap-3 py-1">
              <Skeleton height="2rem" borderRadius="6px" />
              <Skeleton height="2rem" borderRadius="6px" />
              <Skeleton height="2rem" borderRadius="6px" />
              <Skeleton height="2rem" borderRadius="6px" />
            </div>
          ))}
        </div>
      )}

      {variant === 'cards' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: rows }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center gap-3">
                <Skeleton shape="circle" size="2.75rem" />
                <div className="flex-1 space-y-2">
                  <Skeleton width="70%" height="1rem" borderRadius="6px" />
                  <Skeleton width="45%" height="0.75rem" borderRadius="6px" />
                </div>
              </div>
              <Skeleton width="100%" height="3.5rem" borderRadius="8px" />
              <div className="flex justify-between pt-1">
                <Skeleton width="35%" height="1.5rem" borderRadius="999px" />
                <Skeleton width="25%" height="1.5rem" borderRadius="6px" />
              </div>
            </div>
          ))}
        </div>
      )}

      {variant === 'detail' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-2 flex-1">
              <Skeleton width="55%" height="1.75rem" borderRadius="8px" />
              <Skeleton width="35%" height="1rem" borderRadius="6px" />
            </div>
            <Skeleton width="8rem" height="2.25rem" borderRadius="8px" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: rows }).map((_, idx) => (
              <div key={idx} className="space-y-2">
                <Skeleton width="30%" height="0.85rem" borderRadius="4px" />
                <Skeleton width="100%" height="2.25rem" borderRadius="8px" />
              </div>
            ))}
          </div>
        </div>
      )}

      {variant === 'form' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-2xl space-y-5">
          <Skeleton width="45%" height="1.5rem" borderRadius="8px" />
          {Array.from({ length: rows }).map((_, idx) => (
            <div key={idx} className="space-y-2">
              <Skeleton width="28%" height="0.85rem" borderRadius="4px" />
              <Skeleton width="100%" height="2.5rem" borderRadius="8px" />
            </div>
          ))}
          <div className="flex justify-end gap-3 pt-2">
            <Skeleton width="6.5rem" height="2.5rem" borderRadius="8px" />
            <Skeleton width="8rem" height="2.5rem" borderRadius="8px" />
          </div>
        </div>
      )}
    </div>
  );
}
