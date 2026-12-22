import 'bootstrap/dist/css/bootstrap.min.css';
import type { Metadata } from 'next';
import 'react-toastify/dist/ReactToastify.css';
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/components.css';
import '@/styles/bootstrap.css';
import '@/styles/toasts.css';
import '@/styles/motion.css';
import ToastProvider from '@/components/ToastProvider';
import { gameName } from '@/lib/brand';
import { motionScript } from '@/lib/motionScript';

export const metadata = {
  title: gameName,
  description: '3D ping pong in your browser, against friends, strangers or the computer.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-bs-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
        <link rel="icon" href="/assets/images/icons/LOGO.svg" sizes="any" />
      </head>
      <body>
        <ToastProvider children={children} />
      </body>
    </html>
  );
}
