import React from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-white border border-dashed border-slate-300 rounded-2xl">
      <div className="p-3 mb-3 rounded-full bg-slate-50 text-slate-400">
        {icon || <Inbox className="w-8 h-8 stroke-[1.5]" />}
      </div>
      <h3 className="text-base font-bold text-slate-800">{title}</h3>
      <p className="max-w-sm mt-1 text-xs text-slate-500">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center px-3.5 py-2 text-xs font-semibold text-white bg-brand-primary hover:bg-brand-primary-dark rounded-lg transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
