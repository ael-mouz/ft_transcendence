import React from 'react';
import Link from 'next/link';
import Avatar from '@/components/Avatar/Avatar';
import styles from './styles/table.module.css';

/** One match, told from the side of the player whose history it is. */
export interface MatchRow {
  match_id: number;
  opponent: string;
  opponent_image: string | null;
  score: number;
  opponent_score: number;
  result: 'WIN' | 'LOSS';
  date: string;
}

interface Props {
  matches: MatchRow[];
  empty?: string;
}

const formatDate = (value: string) => {
  const date = new Date(value);
  const thisYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: thisYear ? undefined : 'numeric' });
};

const formatFull = (value: string) =>
  new Date(value).toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' });

export default function MatchHistory({ matches, empty = 'No matches yet. Play one and it shows up here.' }: Props) {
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
                <Link href={`/profile/${match.opponent}`}>
                  <Avatar src={match.opponent_image} />
                  <span className="truncate">{match.opponent}</span>
                </Link>
              </td>
              <td className={styles.points}>
                {match.score}–{match.opponent_score}
              </td>
              <td className={styles.date} title={formatFull(match.date)}>
                {formatDate(match.date)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
