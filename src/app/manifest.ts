import { brand } from '@/config/brand';
import type { MetadataRoute } from 'next';

/** The name and icon a phone shows when someone adds the site to the home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand.apps.tutor,
    short_name: brand.apps.tutor,
    start_url: '/',
    display: 'browser',
    background_color: brand.themeColor,
    theme_color: brand.themeColor,
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
