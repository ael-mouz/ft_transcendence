import React from 'react';
import Link from 'next/link';
import Avatar from '@/components/Avatar/Avatar';
import { formatDay, formatMoment } from '@/lib/stats';
import { writtenName } from '@/lib/serverWords';
import { t } from '@/lib/text';
import { useTimeZone } from '@/lib/timeZone';
import styles from './styles/table.module.css';

/** One match, told from the side of the player whose history it is. */
export interface MatchRow {
  match_id: number;
  /** Null when the account is gone. */
  opponent: string | null;
  opponent_image: string | null;
  /** The computer has no profile. */
  is_computer?: boolean;
  score: number;
  opponent_score: number;
  result: 'WIN' | 'LOSS';
  date: string;
}

interface Props {
  matches: MatchRow[];
  empty?: string;
}

const formatDate = (value: string, timeZone: string) => {
  const yearOf = (date: Date) => date.toLocaleDateString('en-US', { year: 'numeric', timeZone });
  return formatDay(value, timeZone, yearOf(new Date(value)) !== yearOf(new Date()));
};

export default function MatchHistory({ matches, empty = t('history.empty') }: Props) {
  const timeZone = useTimeZone();
  if (matches.length === 0) return <p className="empty">{empty}</p>;

  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">{t('history.result')}</th>
            <th scope="col">{t('history.opponent')}</th>
            <th scope="col">{t('history.score')}</th>
            <th scope="col">{t('history.date')}</th>
          </tr>
        </thead>
        <tbody>
          {matches.map((match) => (
            <tr key={match.match_id}>
              <td>
                <span className={`result ${match.result === 'WIN' ? 'win' : 'loss'}`}>
                  {match.result === 'WIN' ? t('stats.result.win') : t('stats.result.loss')}
                </span>
              </td>
              <td className={styles.opponent}>
                {match.is_computer || !match.opponent ? (
                  <span className={styles.player}>
                    <Avatar src={match.opponent_image} />
                    <span className="truncate">{writtenName(match.opponent) ?? '–'}</span>
                  </span>
                ) : (
                  <Link href={`/profile/${match.opponent}`} className={styles.player}>
                    <Avatar src={match.opponent_image} />
                    <span className="truncate">{match.opponent}</span>
                  </Link>
                )}
              </td>
              <td className={styles.points}>
                <Link href={`/match/${match.match_id}`} title={t('stats.platform.view')}>
                  {match.score}–{match.opponent_score}
                </Link>
              </td>
              <td className={styles.date} title={formatMoment(match.date, timeZone)}>
                {formatDate(match.date, timeZone)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
