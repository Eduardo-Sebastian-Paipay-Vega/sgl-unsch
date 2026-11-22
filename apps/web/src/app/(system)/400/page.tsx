import React from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default function BadRequestPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <ErrorScreen code={400} />
    </main>
  );
}
