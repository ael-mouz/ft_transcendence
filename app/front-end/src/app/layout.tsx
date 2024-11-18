import '@/styles';
import type { Metadata, Viewport } from 'next';
import Announcer from '@/components/Announcer';
import Hints from '@/components/Hints/Hints';
import ToastProvider from '@/components/ToastProvider';
import { gameName } from '@/lib/brand';
import { motionScript } from '@/lib/motionScript';

export const metadata: Metadata = {
  title: gameName,
  description: '3D ping pong in your browser, against friends, strangers or the computer.',
};

/** Colors the browser's own bars on phones, like --bg. */
export const viewport: Viewport = { themeColor: '#0d0d17' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-bs-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
        <link rel="icon" href="/assets/images/icons/LOGO.svg" sizes="any" />
      </head>
      <body>
        <ToastProvider children={children} />
        <Hints />
        <Announcer />
      </body>
    </html>
  );
}
