import { gameName } from '@/lib/brand';
import styles from './Wordmark.module.css';

/** The name of the game. It takes the font size around it. */
export default function Wordmark({ className = '' }: { className?: string }) {
  return <span className={`${styles.wordmark} ${className}`}>{gameName}</span>;
}
