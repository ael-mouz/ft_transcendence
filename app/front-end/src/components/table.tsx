import React from 'react';
import Link from 'next/link';
import Avatar from '@/components/Avatar/Avatar';
import { formatDay, formatMoment } from '@/lib/stats';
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
  const day = formatDay(value, timeZone);
  const year = yearOf(new Date());
  return yearOf(new Date(value)) === year ? day.replace(`, ${year}`, '') : day;
};

export default function MatchHistory({ matches, empty = 'No matches yet. Play one and it shows up here.' }: Props) {
  const timeZone = useTimeZone();
  if (matches.length === 0) return <p className="empty">{empty}</p>;

  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Result</th>
            <th scope="col">Opponent</th>
            <th scope="col">Score</th>
            <th scope="col">Date</th>
          </tr>
        </thead>
        <tbody>
          {matches.map((match) => (
            <tr key={match.match_id}>
              <td>
                <span className={`result ${match.result === 'WIN' ? 'win' : 'loss'}`}>
                  {match.result === 'WIN' ? 'Win' : 'Loss'}
                </span>
              </td>
              <td className={styles.opponent}>
                {match.is_computer || !match.opponent ? (
                  <span className={styles.player}>
                    <Avatar src={match.opponent_image} />
                    <span className="truncate">{match.opponent ?? '–'}</span>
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
