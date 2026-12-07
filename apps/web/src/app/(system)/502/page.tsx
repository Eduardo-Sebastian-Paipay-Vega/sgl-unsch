import React from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default async function GatewayErrorPage({
  searchParams
}: {
  searchParams: Promise<{ code?: string | string[]; traceId?: string | string[] }>;
}) {
  const params = await searchParams;
  const code = params.code === '504' ? 504 : 502;
  const traceId =
    typeof params.traceId === 'string' ? params.traceId : undefined;

  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <ErrorScreen code={code} traceId={traceId} />
    </main>
  );
}
