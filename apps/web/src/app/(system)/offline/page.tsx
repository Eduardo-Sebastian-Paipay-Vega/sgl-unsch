import React from 'react';
import { OfflineIndicator } from '@/shared/system-states/OfflineIndicator';

export default function OfflinePage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <OfflineIndicator fullScreen forceVisible />
    </main>
  );
}
