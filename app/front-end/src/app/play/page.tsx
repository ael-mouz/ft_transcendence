import dynamic from 'next/dynamic';
import Link from 'next/link';
import ContrastToggle from '@/components/ContrastToggle';
import InterfaceSounds from '@/components/InterfaceSounds';
import Loader from '@/components/Loader/Loader';
import SoundToggle from '@/components/SoundToggle/SoundToggle';
import Wordmark from '@/components/Wordmark/Wordmark';
import { titled } from '@/lib/pageTitle';
import { t } from '@/lib/text';
import styles from './play.module.css';

/** What the match shows depends on what this browser remembers, so the server can't draw it. */
const GuestMatch = dynamic(() => import('./GuestMatch'), { ssr: false, loading: () => <Loader size="page" /> });

export const generateMetadata = titled('access.title.play');

/** A match against the computer for visitors without an account. */
export default function PlayPage() {
  return (
    <div className={styles.page}>
      <InterfaceSounds />
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          <Wordmark />
        </Link>
        <p className={`by-key ${styles.keys}`}>
          <kbd>↑</kbd> <kbd>↓</kbd> {t('guest.move')} <kbd>Enter</kbd> {t('guest.attack')} <kbd>Space</kbd>{' '}
          {t('guest.pause')}
        </p>
        <div className={styles.tools}>
          <ContrastToggle />
          <SoundToggle />
          <Link className="button quiet small" href="/sign-in">
            {t('error.signIn')}
          </Link>
        </div>
      </header>
      <main className={styles.main}>
        <GuestMatch />
      </main>
    </div>
  );
}
