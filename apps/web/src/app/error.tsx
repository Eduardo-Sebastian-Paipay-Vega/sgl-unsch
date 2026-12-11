'use client';

import dynamic from 'next/dynamic';
import React, { useEffect } from 'react';

/* Carga diferida: ver RootStateView (evita PrimeReact en la primera carga del landing). */
const RootStateView = dynamic(() => import('@/shared/system-states/RootStateView'), { ssr: false });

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

  return <RootStateView code={500} traceId={error.digest} onRetry={reset} />;
}
