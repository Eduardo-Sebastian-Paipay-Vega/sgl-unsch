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
      }
    ];
  }
};

export default nextConfig;
