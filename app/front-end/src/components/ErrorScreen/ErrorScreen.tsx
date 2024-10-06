import { t } from '@/lib/text';
import styles from './ErrorScreen.module.css';

interface Props {
  /** Fills the window, for errors outside the signed-in pages. */
  fullscreen?: boolean;
}

/** Shown in place of a page that stopped working. */
export default function ErrorScreen({ fullscreen = false }: Props) {
  return (
    <div className={`${styles.screen} ${fullscreen ? styles.fullscreen : ''}`} role="alert">
      <h1 className="page-title">{t('error.title')}</h1>
      <p className={styles.message}>{t('error.message')}</p>
      <div className={styles.actions}>
        {/* Full page loads, because the page and the data it holds can't be trusted any more */}
        <button type="button" className="button" onClick={() => window.location.reload()}>
          {t('error.retry')}
        </button>
        <a className="button quiet" href="/dashboard">
          {t('error.home')}
        </a>
      </div>
    </div>
  );
}
