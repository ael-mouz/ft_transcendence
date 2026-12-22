import Link from 'next/link';
import LandingScene from '@/components/LandingScene/LandingScene';
import WakeServer from '@/components/WakeServer';
import styles from './styles/LandingPage.module.css';

const LandingPage = () => {
  return (
    <div className={styles.page}>
      <WakeServer />
      <header className={styles.header}>
        <span className="wordmark">VAL-PONG</span>
        <Link className="button quiet small" href="/sign-in">
          Sign in
        </Link>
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
            3D ping pong in your browser. Play a friend on one keyboard, find an opponent online, or fight through an
            eight-player knockout.
          </p>
          <div className={styles.actions}>
            <Link className={`button ${styles.cta}`} href="/sign-up">
              Create account
            </Link>
            <Link className={`button quiet ${styles.cta}`} href="/sign-in">
              Sign in
            </Link>
          </div>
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
