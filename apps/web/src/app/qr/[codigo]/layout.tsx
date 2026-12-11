/**
 * SCR-002 · `/qr/[codigo]` · RF-047, RF-059 — layout PÚBLICO (fuera de `(dashboard)`):
 * `LandingShell` institucional sin sidebar ni header interno. La ficha no se indexa.
 */
import type { Metadata } from 'next';
import { PublicQrShell } from '@/modules/assets/screens/qr-public';
import { PrimeShell } from '@/shared/prime/PrimeShell';

export const metadata: Metadata = {
  title: 'Ficha pública del bien patrimonial',
  description: 'Consulta pública segura de un bien patrimonial de laboratorio y reporte guiado de fallas.',
  robots: { index: false, follow: false }
};

export default function QrPublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <PrimeShell>
      <PublicQrShell>{children}</PublicQrShell>
    </PrimeShell>
  );
}
