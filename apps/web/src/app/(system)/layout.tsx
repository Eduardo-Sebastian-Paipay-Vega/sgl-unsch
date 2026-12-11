import React from 'react';
import { PublicShell } from '@/shared/components/public-shell';
import { PrimeShell } from '@/shared/prime/PrimeShell';

/** Grupo `(system)`: páginas de estado HTTP/sistema dentro del shell público estándar. */
export default function SystemLayout({ children }: { children: React.ReactNode }) {
  return (
    <PrimeShell>
      <PublicShell>{children}</PublicShell>
    </PrimeShell>
  );
}
