import '@fontsource-variable/plus-jakarta-sans';
import '@/ui/globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { RegisterSW } from '@/ui/RegisterSW';

export const metadata: Metadata = {
  title: 'Desenvolva',
  description: 'Menos preocupação. Mais vida.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  themeColor: '#F6F4EF',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
