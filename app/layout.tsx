import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/vollkorn/400.css';
import '@fontsource/vollkorn/400-italic.css';
import '@fontsource/vollkorn/600.css';
import '@fontsource/vollkorn/700.css';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@/src/ui/style.css';
import '@/src/ui/mobile.css';
import './site.css';
import Stage from '@/components/Stage';

export const metadata: Metadata = { title: 'Wild Frontier: The Mystery of Sinwan', description: 'A 3D open-world mystery adventure in ten chapters.', appleWebApp: { capable: true, title: 'Wild Frontier', statusBarStyle: 'black-translucent' }, icons: { icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' fill='%230f1b1c'/><rect x='8' y='7' width='16' height='18' fill='%23cfd3bd'/></svg>" } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0a1218' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><Stage />{children}</body></html>;
}
