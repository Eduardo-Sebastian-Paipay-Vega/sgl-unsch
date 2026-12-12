import type { Metadata } from 'next';
import { LandingPage } from '@/modules/landing';
import { resolveLandingMedia } from '@/modules/landing/media';
import { fetchLandingMediaManifest } from '@/modules/landing/media.server';
import { WebAnalyticsBeacon } from '@/shared/analytics/WebAnalyticsBeacon';

/**
 * Se renderiza por petición: lee el manifiesto de imágenes que el ADMIN reemplaza desde `/imagenes-portal`
 * (R2, caché de 30 s en el borde), con respaldo en las imágenes de public/brand/.
 */
export const dynamic = 'force-dynamic';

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
    // La vista previa al compartir conserva el PNG empaquetado: no todas las redes aceptan WebP.
    images: [{ url: '/brand/unsch-labs.png', width: 664, height: 217, alt: 'UNSCH Labs' }]
  }
};

export default async function HomePage() {
  const media = resolveLandingMedia(await fetchLandingMediaManifest());
  return (
    <>
      <LandingPage media={media} />
      {/* C-06 (CHG-0011): solo se emite si NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN está definido. */}
      <WebAnalyticsBeacon />
    </>
  );
}

