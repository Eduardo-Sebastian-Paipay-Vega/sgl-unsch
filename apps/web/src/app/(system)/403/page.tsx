import React from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default function ForbiddenPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <ErrorScreen code={403} />
    </main>
  );
}
