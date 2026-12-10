import React from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default async function ServerErrorPage({
  searchParams
}: {
  searchParams: Promise<{ traceId?: string | string[] }>;
}) {
  const params = await searchParams;
  const traceId =
    typeof params.traceId === 'string' ? params.traceId : undefined;

  return <ErrorScreen code={500} traceId={traceId} />;
}
