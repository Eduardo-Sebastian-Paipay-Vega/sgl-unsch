import { Geist_Mono, Inter } from 'next/font/google';

/**
 * Tipografías confirmadas en la referencia (document.fonts): Inter 100–900 y
 * Geist Mono 100–900. Ambas tienen licencia SIL OFL 1.1 y se autoalojan con
 * next/font (sin peticiones a Google en tiempo de ejecución).
 */
export const landingSans = Inter({
  subsets: ['latin'],
  variable: '--font-landing-sans',
  display: 'swap'
});

export const landingMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-landing-mono',
  display: 'swap',
  // Solo la usa el modal de HeroVideo: no se precarga en cada visita al landing.
  preload: false
});
