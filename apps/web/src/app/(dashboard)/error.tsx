'use client';

import React, { useEffect } from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default function DashboardError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[DashboardErrorBoundary]', error);
    }
  }, [error]);

  return (
    <div
      role="region"
      aria-label="Estado de error de vista"
      className="min-h-[60vh] flex items-center justify-center"
    >
      <ErrorScreen
        code={500}
        traceId={error.digest ?? 'ui-boundary'}
        description="Ocurrió un problema inesperado al renderizar esta vista. Puedes reintentar o volver al inicio."
        onRetry={reset}
      />
    </div>
  );
}
