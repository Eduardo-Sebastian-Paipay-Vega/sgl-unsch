import React from 'react';
import { PrimeShell } from '@/shared/prime/PrimeShell';

/**
 * TerminalFullScreenLayout — grupo de rutas `(terminal)` (SCR-037 `/inventario-movil`).
 * Pantalla completa, oscura y de alto contraste para uso en sótanos/campo con smartphone
 * vertical: sin EnterpriseSidebar ni cabecera del dashboard (no depende de `(dashboard)/layout`).
 * Solo tokens de diseño (gray-black, accent-ivory); cero hex.
 */
export default function TerminalLayout({ children }: { children: React.ReactNode }) {
  return (
    <PrimeShell>
      <div className="terminal-fixed-dark min-h-dvh bg-gray-black text-zinc-100 antialiased [color-scheme:dark]">{children}</div>
    </PrimeShell>
  );
}
