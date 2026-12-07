import React from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default async function MaintenancePage({
  searchParams
}: {
  searchParams: Promise<{
    eta?: string | string[];
    traceId?: string | string[];
    returnUrl?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const estimatedReturn =
    typeof params.eta === 'string' ? params.eta : undefined;
  const traceId =
    typeof params.traceId === 'string' ? params.traceId : undefined;
  const returnUrl =
    typeof params.returnUrl === 'string' ? params.returnUrl : undefined;

  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <ErrorScreen
        code={503}
        estimatedReturn={estimatedReturn}
        traceId={traceId}
        returnUrl={returnUrl}
      />
    </main>
  );
}
