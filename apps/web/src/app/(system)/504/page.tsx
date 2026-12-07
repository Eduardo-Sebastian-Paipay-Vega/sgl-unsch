import React from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default async function GatewayTimeoutPage({
  searchParams
}: {
  searchParams: Promise<{ traceId?: string | string[] }>;
}) {
  const params = await searchParams;
  const traceId =
    typeof params.traceId === 'string' ? params.traceId : undefined;

  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <ErrorScreen code={504} traceId={traceId} />
    </main>
  );
}
