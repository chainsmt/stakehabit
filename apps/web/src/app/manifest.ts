import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'StakeHabit',
    short_name: 'StakeHabit',
    description: 'Stake on your habits against a friend.',
    start_url: '/challenges',
    display: 'standalone',
    background_color: '#e8eef6',
    theme_color: '#e8eef6',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
