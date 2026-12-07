import React from 'react';
import { OfflineIndicator } from '@/shared/system-states/OfflineIndicator';

export default function OfflinePage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <OfflineIndicator fullScreen forceVisible />
    </main>
  );
}
