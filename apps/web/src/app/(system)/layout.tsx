import React from 'react';
import { PublicShell } from '@/shared/components/public-shell';

/** Grupo `(system)`: páginas de estado HTTP/sistema dentro del shell público estándar. */
export default function SystemLayout({ children }: { children: React.ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
