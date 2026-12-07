import React from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default async function RateLimitPage({
  searchParams
}: {
  searchParams: Promise<{ retryAfter?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw =
    typeof params.retryAfter === 'string'
      ? Number.parseInt(params.retryAfter, 10)
      : NaN;
  const retryAfterSeconds = Number.isFinite(raw) && raw > 0 ? raw : 30;

  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <ErrorScreen code={429} retryAfterSeconds={retryAfterSeconds} />
    </main>
  );
}
