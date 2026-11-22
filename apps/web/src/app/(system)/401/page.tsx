import React from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default async function UnauthorizedPage({
  searchParams
}: {
  searchParams: Promise<{ returnUrl?: string | string[] }>;
}) {
  const params = await searchParams;
  const returnUrl =
    typeof params.returnUrl === 'string' ? params.returnUrl : undefined;

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <ErrorScreen code={401} returnUrl={returnUrl} />
    </main>
  );
}
