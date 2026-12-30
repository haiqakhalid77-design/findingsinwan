import type { MetadataRoute } from 'next';

/** Lets phones add the game to the home screen and open it without browser bars. */
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'Wild Frontier: The Mystery of Sinwan', short_name: 'Wild Frontier', description: 'A 3D open-world mystery adventure in ten chapters.', start_url: '/play', display: 'fullscreen', orientation: 'any', background_color: '#0a1218', theme_color: '#0a1218', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] };
}
