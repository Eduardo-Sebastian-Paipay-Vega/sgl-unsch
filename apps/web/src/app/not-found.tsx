import React from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default function NotFoundPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <ErrorScreen code={404} />
    </main>
  );
}
