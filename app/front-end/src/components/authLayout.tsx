import Link from 'next/link';
import styles from './styles/authLayout.module.css';

interface Props {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

/** Two halves: the duel on the left, the form on the right. */
export default function AuthLayout({ title, subtitle, children }: Props) {
  return (
    <main className={styles.layout}>
      <div className={styles.art}>
        <img src="/assets/images/Backgrounds/Ping_Pong_Battle_4.png" alt="" />
      </div>
      <div className={styles.side}>
        <div className={styles.content}>
          <Link href="/" className={`wordmark ${styles.brand}`}>
            VAL-PONG
          </Link>
          <h1 className="page-title">{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          {children}
        </div>
      </div>
    </main>
  );
}
