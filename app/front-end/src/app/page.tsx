import Link from 'next/link';
import LandingScene from '@/components/LandingScene/LandingScene';
import ContrastToggle from '@/components/ContrastToggle';
import InterfaceSounds from '@/components/InterfaceSounds';
import SoundToggle from '@/components/SoundToggle/SoundToggle';
import WakeServer from '@/components/WakeServer';
import Wordmark from '@/components/Wordmark/Wordmark';
import { t } from '@/lib/text';
import styles from './styles/LandingPage.module.css';

const LandingPage = () => {
  return (
    <div className={styles.page}>
      <WakeServer />
      <InterfaceSounds />
      <header className={styles.header}>
        <Wordmark />
        <div className={styles.tools}>
          <ContrastToggle />
          <SoundToggle />
          <Link className="button quiet small" href="/sign-in">
            Sign in
          </Link>
        </div>
      </header>
      <main className={styles.hero}>
        <LandingScene />
        <div className={styles.copy}>
          <h1 className={styles.headline}>
            First to
            <br />
            <em>seven</em>
            <br />
            wins
          </h1>
          <p className={styles.lead}>
            3D ping pong in your browser. Play a friend on one device, find an opponent online, or fight through an
            eight-player knockout.
          </p>
          <div className={styles.actions}>
            <Link className="button hero" href="/play">
              {t('guest.play')}
            </Link>
            <Link className={`button quiet ${styles.cta}`} href="/sign-up">
              {t('guest.createAccount')}
            </Link>
          </div>
          <p className={styles.free}>{t('guest.free')}</p>
        </div>
      </main>
      <footer className={styles.footer}>
        <span>© 2024 ft_transcendence</span>
        <a href="https://github.com/zakarm/ft_transcendence" target="_blank" rel="noopener noreferrer">
          Made by zmrabet, ael-mouz, mfouadi and onouakch
        </a>
      </footer>
    </div>
  );
};

export default LandingPage;
