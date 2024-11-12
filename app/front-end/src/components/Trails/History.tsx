'use client';
import Link from 'next/link';
import { arenaText } from '@/lib/game/arsenal';
import { formatDay } from '@/lib/stats';
import { useTimeZone } from '@/lib/timeZone';
import { t } from '@/lib/text';
import type { SavedMatch, SavedPlayer } from '@/lib/trails/types';
import Change from './Change';
import styles from './History.module.css';

/** In the order they finished. */
export const byPlace = (players: SavedPlayer[]) => [...players].sort((a, b) => (a.place ?? 9) - (b.place ?? 9));

/* A player's matches, each told from their side. */
export default function History({ matches, username }: { matches: SavedMatch[]; username: string }) {
  const timeZone = useTimeZone();
  if (!matches.length) return <p className="empty">{t('trails.history.empty')}</p>;
  return (
    <ul className={styles.list}>
      {matches.map((match) => {
        const me = match.players.find((player) => player.username === username);
        const rivals = byPlace(match.players).filter((player) => player !== me);
        return (
          <li key={match.id}>
            <Link href={`/game/trails/match/${match.id}`} className={styles.row}>
              <span className={`result ${me?.is_winner ? 'win' : 'loss'}`}>
                {t('trails.history.place', { place: me?.place ?? '–', count: match.players.length })}
              </span>
              <span className={styles.main}>
                <span className="truncate">{rivals.map(({ name }) => name).join(', ')}</span>
                <span className={styles.meta}>
                  {t(`trails.mode.${match.mode}`)}, {arenaText(match.arena).name}, {formatDay(match.date, timeZone)}
                </span>
              </span>
              {me?.rating && (
                <span className={styles.rating}>
                  <Change before={me.rating[0]} after={me.rating[1]} />
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
