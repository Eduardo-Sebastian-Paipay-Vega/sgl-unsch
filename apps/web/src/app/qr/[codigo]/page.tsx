/**
 * SCR-002 · `/qr/[codigo]` · Ficha pública segura QR + reporte guiado (RF-047, RF-059)
 * CMP-001..CMP-005 en `modules/assets/screens/qr-public`.
 *
 * Esta página solo orquesta la ruta. Estados cubiertos por la pantalla:
 *  - Ideal: ficha pública cerrada + CTA de reporte.
 *  - Loading: Skeleton de la ficha (fallback de Suspense y carga > 300 ms).
 *  - Empty: 404 "Código QR o bien patrimonial no encontrado o inactivo".
 *  - Error: 429 con cuenta regresiva; red/5xx con Reintentar y Toast sticky (traceId).
 *  - Overflow: truncate + Tooltip en valores largos.
 */
import { Suspense } from 'react';
import { QrFichaSkeleton, QrPublicScreen } from '@/modules/assets/screens/qr-public';

export default function QrPublicPage() {
  return (
    <Suspense fallback={<QrFichaSkeleton visible />}>
      <QrPublicScreen />
    </Suspense>
  );
}
