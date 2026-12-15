import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'StakeHabit',
    short_name: 'StakeHabit',
    description: 'Stake on your habits against a friend.',
    start_url: '/',
    display: 'standalone',
    background_color: '#e8eef6',
    theme_color: '#e8eef6',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
