import React from 'react';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default async function ForbiddenPage({
  searchParams
}: {
  searchParams: Promise<{ returnUrl?: string | string[] }>;
}) {
  const params = await searchParams;
  const returnUrl =
    typeof params.returnUrl === 'string' ? params.returnUrl : undefined;

  return <ErrorScreen code={403} returnUrl={returnUrl} />;
}
