import type { NextConfig } from 'next';

const apiUrl = process.env.API_URL ?? 'http://127.0.0.1:4000';

const config: NextConfig = {
  // Relayed transactions are answered after on-chain confirmation.
  experimental: { proxyTimeout: 90_000 },
  // Smaller than WebP for the pictures of the home page.
  images: { formats: ['image/avif', 'image/webp'] },
  // On Vercel, app/api/[...path]/route.ts runs the API instead.
  rewrites: async () =>
    process.env.VERCEL
      ? []
      : [{ source: '/api/:path*', destination: `${apiUrl}/:path*` }],
  serverExternalPackages: [
    '@nestjs/common',
    '@nestjs/core',
    '@nestjs/platform-express',
  ],
};

export default config;
