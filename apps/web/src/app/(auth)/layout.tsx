import React from 'react';
import { PublicShell } from '@/shared/components/public-shell';

/** Grupo `(auth)`: `/login` dentro del shell público estándar. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
