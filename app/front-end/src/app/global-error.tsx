'use client';

import '@/styles';
import ErrorScreen from '@/components/ErrorScreen/ErrorScreen';

/** Replaces the whole document when the root layout itself fails. */
export default function GlobalError() {
  return (
    <html lang="en" data-bs-theme="dark">
      <body>
        <ErrorScreen fullscreen />
      </body>
    </html>
  );
}
