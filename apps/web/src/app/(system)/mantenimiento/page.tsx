import React from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default async function MaintenancePage({
  searchParams
}: {
  searchParams: Promise<{ eta?: string | string[] }>;
}) {
  const params = await searchParams;
  const estimatedReturn =
    typeof params.eta === 'string' ? params.eta : undefined;

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <ErrorScreen code={503} estimatedReturn={estimatedReturn} />
    </main>
  );
}
