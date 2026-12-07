'use client';

import React, { useEffect } from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default function SegmentError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[SegmentErrorBoundary]', error);
    }
  }, [error]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <ErrorScreen
        code={500}
        traceId={error.digest}
        onRetry={reset}
      />
    </main>
  );
}
