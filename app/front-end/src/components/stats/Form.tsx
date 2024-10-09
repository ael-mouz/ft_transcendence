import Link from 'next/link';
import type { MatchLine, Streak } from '@/lib/stats';
import { t } from '@/lib/text';
import styles from './stats.module.css';

/** The last results, latest on the right. Each one opens its match. */
export default function Form({ matches }: { matches: MatchLine[] }) {
  return (
    <ol className={styles.form} aria-label={t('stats.highlights.form', { count: matches.length })}>
      {matches.map(({ match_id, won, score, opponent_score, opponent }) => {
        const result = t(won ? 'stats.result.win' : 'stats.result.loss');
        const label = `${result} ${score}–${opponent_score}${
          opponent ? ` ${t('stats.against', { name: opponent })}` : ''
        }`;
        return (
          <li key={match_id}>
            <Link
              href={`/match/${match_id}`}
              className={won ? styles.won : styles.lost}
              title={label}
              aria-label={label}
            >
              {result[0]}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export function describeStreak({ current }: Streak) {
  if (!current) return t('stats.streak.none');
  if (current === 1) return t('stats.streak.win');
  if (current === -1) return t('stats.streak.loss');
  return t(current > 0 ? 'stats.streak.wins' : 'stats.streak.losses', { count: Math.abs(current) });
}
