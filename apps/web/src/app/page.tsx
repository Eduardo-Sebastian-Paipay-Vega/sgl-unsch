import type { Metadata } from 'next';
import { LandingPage } from '@/modules/landing';

/**
 * SCR-001 (`/`) — Portal Público / Landing Page Institucional UNSCH Labs.
 * Integra el directorio público de laboratorios con manejo completo de los 5 estados UI:
 * Ideal, Loading / Skeleton, Empty (sin resultados) y Error (con opción de Reintentar).
 */
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: 'unsch labs · gestión de laboratorios universitarios',
  description:
    'Inventario con código QR, mesa de ayuda con OTIC, aforo de salas y evidencias para SUNEDU e ICACIT en una sola plataforma para los laboratorios de la UNSCH.',
  openGraph: {
    title: 'unsch labs',
    description: 'Los laboratorios de tu universidad, en un solo lugar.',
    type: 'website',
    locale: 'es_PE',
    images: [{ url: '/brand/unsch-labs.png', width: 664, height: 217, alt: 'UNSCH Labs' }]
  }
};

export default function HomePage() {
  return <LandingPage />;
}

