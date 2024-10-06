import Link from 'next/link';
import Wordmark from '@/components/Wordmark/Wordmark';
import styles from './styles/authLayout.module.css';

interface Props {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

/** Two halves: the match art on the left, the form on the right. */
export default function AuthLayout({ title, subtitle, children }: Props) {
  return (
    <main className={styles.layout}>
      <div className={styles.art}>
        <img src="/assets/images/art/online.jpg" alt="" />
      </div>
      <div className={styles.side}>
        <div className={styles.content}>
          <Link href="/" className={styles.brand}>
            <Wordmark />
          </Link>
          <h1 className="page-title">{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          {children}
        </div>
      </div>
    </main>
  );
}
