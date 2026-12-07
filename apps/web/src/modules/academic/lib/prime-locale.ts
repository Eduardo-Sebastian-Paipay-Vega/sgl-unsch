import { registerSpanishPrimeLocale } from '@/shared/prime/locale';

/**
 * Registra el locale español (`es`) en PrimeReact de forma idempotente
 * para todos los componentes de la aplicación.
 */
export function ensureSpanishPrimeLocale(): void {
  registerSpanishPrimeLocale();
}

ensureSpanishPrimeLocale();
