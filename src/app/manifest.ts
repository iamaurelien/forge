import type { MetadataRoute } from 'next';
import { getPublicConfig } from '@/lib/config';

export default function manifest(): MetadataRoute.Manifest {
  const { appName } = getPublicConfig();

  return {
    name: `${appName} — Workout Log`,
    short_name: appName,
    description: 'Personal mobile-first home workout log and progress tracker.',
    start_url: '/',
    display: 'standalone',
    background_color: '#121518',
    theme_color: '#121518',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon-192.svg',
        sizes: '192x192',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icon-512.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
