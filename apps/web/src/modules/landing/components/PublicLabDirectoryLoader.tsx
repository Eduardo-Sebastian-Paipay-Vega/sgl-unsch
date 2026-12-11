'use client';

import { PrimeProvider } from '@/shared/providers/prime-provider';
import '@/shared/prime/prime-styles.css';
import { PublicLabDirectorySection } from './PublicLabDirectorySection';

/**
 * Chunk diferido del directorio público: trae PrimeReact (JS + tema) solo cuando la sección
 * se acerca a la pantalla. Lo importa `LazyLabDirectory`.
 */
export default function PublicLabDirectoryLoader({ contactEmail }: { contactEmail: string }) {
  return (
    <PrimeProvider>
      <PublicLabDirectorySection contactEmail={contactEmail} />
    </PrimeProvider>
  );
}
