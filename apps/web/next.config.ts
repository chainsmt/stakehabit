import type { NextConfig } from 'next';

const apiUrl = process.env.API_URL ?? 'http://127.0.0.1:4000';

const config: NextConfig = {
  // Relayed transactions are answered after on-chain confirmation.
  experimental: { proxyTimeout: 90_000 },
  rewrites: async () => [
    { source: '/api/:path*', destination: `${apiUrl}/:path*` },
  ],
};

export default config;
