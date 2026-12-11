import type { ReactNode } from 'react';
import { PrimeProvider } from '@/shared/providers/prime-provider';
import { SystemStateRuntime } from '@/shared/system-states/SystemStateRuntime';
import './prime-styles.css';

/**
 * Envoltorio de las rutas que usan PrimeReact (sistema, acceso, QR y pantallas de estado).
 * Antes vivía en el layout raíz y el landing público descargaba el tema, la estructura de PrimeReact
 * y su JavaScript sin usarlos.
 */
export function PrimeShell({ children }: { children: ReactNode }) {
  return (
    <PrimeProvider>
      {children}
      <SystemStateRuntime />
    </PrimeProvider>
  );
}
