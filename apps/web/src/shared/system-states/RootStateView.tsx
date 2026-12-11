'use client';

import { PublicShell } from '@/shared/components/public-shell';
import { PrimeShell } from '@/shared/prime/PrimeShell';
import { ErrorScreen } from './ErrorScreen';

/**
 * Pantalla de error/404 del nivel raíz. `app/error.tsx` y `app/not-found.tsx` la cargan con
 * `next/dynamic`: forman parte del paquete de todas las rutas (también del landing) y, importadas
 * de forma directa, metían PrimeReact en la primera carga de `/` aunque nunca se mostraran.
 */
export default function RootStateView({
  code,
  traceId,
  onRetry
}: {
  code: 404 | 500;
  traceId?: string;
  onRetry?: () => void;
}) {
  return (
    <PrimeShell>
      <PublicShell>
        <ErrorScreen code={code} traceId={traceId} onRetry={onRetry} />
      </PublicShell>
    </PrimeShell>
  );
}
