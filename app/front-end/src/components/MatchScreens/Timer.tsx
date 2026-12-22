import useCountdown from '@/lib/useCountdown';
import { t } from '@/lib/text';
import styles from './Timer.module.css';

const HURRY = 5;

/** Seconds left, in red at the end. */
export default function Timer({ endsAt }: { endsAt: number }) {
  const left = Math.ceil(useCountdown(endsAt));
  return (
    <span
      className={`${styles.timer} ${left <= HURRY ? styles.hurry : ''}`}
      role="timer"
      aria-label={t('match.found.seconds', { count: left })}
    >
      {left}
    </span>
  );
}
