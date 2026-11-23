import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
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
