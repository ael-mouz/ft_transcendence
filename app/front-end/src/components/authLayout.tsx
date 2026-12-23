import Link from 'next/link';
import LanguageSwitch from '@/components/LanguageSwitch/LanguageSwitch';
import Slab from '@/components/Slab/Slab';
import Wordmark from '@/components/Wordmark/Wordmark';
import styles from './styles/authLayout.module.css';

interface Props {
  title: string;
  /** The last words of the title, in red. */
  titleEnd: string;
  character: string;
  children: React.ReactNode;
}

/** The form, beside a character. */
export default function AuthLayout({ title, titleEnd, character, children }: Props) {
  return (
    <main className={styles.layout}>
      <Slab character={character} className={styles.slab} />
      <div className={styles.content}>
        <div className={styles.head}>
          <Link href="/" className={styles.brand}>
            <Wordmark hasLogo />
          </Link>
          <LanguageSwitch className="button quiet small" />
        </div>
        <h1 className={styles.title}>
          {title} <em>{titleEnd}</em>
        </h1>
        {children}
      </div>
    </main>
  );
}
