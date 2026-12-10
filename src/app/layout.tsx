import type { Metadata, Viewport } from 'next';
import { SwRegister } from '@/components/SwRegister';
import { getPublicConfig } from '@/lib/config';
import './globals.css';

export function generateMetadata(): Metadata {
  const { appName } = getPublicConfig();
  return {
    title: appName,
    description: 'Personal mobile-first home workout log and progress tracker.',
    applicationName: appName,
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: appName,
    },
    icons: {
      icon: '/icon-192.svg',
      apple: '/icon-192.svg',
    },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#121518',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-[var(--bg-canvas)] text-[var(--ink-primary)] antialiased">
        <SwRegister />
        {children}
      </body>
    </html>
  );
}
