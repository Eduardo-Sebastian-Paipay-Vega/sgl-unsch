import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // En Cloudflare (OpenNext sin binding IMAGES) `/_next/image` devuelve el original sin redimensionar:
    // cada ancho pedido era una descarga duplicada (p. ej. preload 1080w + img 1920w con escala 125 %).
    // Las imágenes del portal ya se publican en WebP a su tamaño de uso, así que se sirven tal cual.
    unoptimized: true
  },
  experimental: {
    optimizePackageImports: ['primereact', 'lucide-react']
  },
  async rewrites() {
    return [
      {
        source: '/500',
        destination: '/error/500'
      },
      {
        // apiFetch redirige los 503 a /mantenimiento; /503 queda como alias del contrato de errores.
        source: '/503',
        destination: '/mantenimiento'
      }
    ];
  }
};

export default nextConfig;
