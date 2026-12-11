import React from 'react';
import { PublicShell } from '@/shared/components/public-shell';
import { PrimeShell } from '@/shared/prime/PrimeShell';

/** Grupo `(auth)`: `/login` dentro del shell público estándar. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <PrimeShell>
      <PublicShell>{children}</PublicShell>
    </PrimeShell>
  );
}
