import React from 'react';
import { PublicShell } from '@/shared/components/public-shell';
import { ErrorScreen } from '@/shared/system-states/ErrorScreen';

export default function NotFoundPage() {
  return (
    <PublicShell>
      <ErrorScreen code={404} />
    </PublicShell>
  );
}
