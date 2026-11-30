import path from 'node:path';
import type { NextConfig } from 'next';

// URL de l'API NestJS (sans /api). En Docker : http://backend:4000
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname),
  // Proxy : le navigateur appelle /api/* sur Next.js, qui relaie vers NestJS (pas de CORS nécessaire)
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;
