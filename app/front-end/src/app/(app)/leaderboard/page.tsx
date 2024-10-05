'use client';

import { useState } from 'react';
import Link from 'next/link';
import Avatar from '@/components/Avatar/Avatar';
import Crest from '@/components/Crest/Crest';
import ErrorScreen from '@/components/ErrorScreen/ErrorScreen';
import Loader from '@/components/Loader/Loader';
import NavBar from '@/components/NavBar/NavBar';
import { t } from '@/lib/text';
import Records from './Records';
import { errorFor } from '@/lib/errors';
import usePageData from '@/lib/pageData';
import styles from './styles.module.css';

interface Player {
  rank: number;
  id: number;
  username: string;
  image_url: string | null;
  is_online: boolean;
  level: number;
  played: number;
  wins: number;
  losses: number;
}

interface Leaderboard {
  players: Player[];
  me: Player | null;
}

const recordsTab = t('stats.platform.tab');

const winRate = ({ wins, played }: Player) => `${Math.round((wins / played) * 100)}%`;

function Podium({ players }: { players: Player[] }) {
  return (
    <ol className={styles.podium}>
      {players.map((player) => (
        <li
          key={player.id}
          className={`panel ${player.rank === 1 ? 'gilded crowned' : ''} ${styles[`place${player.rank}`]}`}
        >
          <Link href={`/profile/${player.username}`}>
            <span className={`honor ${styles.place}`}>{player.rank}</span>
            <Crest src={player.image_url} gold={player.rank === 1} className={styles.crest} />
            <strong className="truncate">{player.username}</strong>
            <span className={styles.meta}>
              Level {Math.floor(player.level)}, {player.wins} {player.wins === 1 ? 'win' : 'wins'}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function Row({ player, mine }: { player: Player; mine: boolean }) {
  return (
    <tr className={mine ? styles.mine : undefined}>
      <td className={styles.rank}>{player.rank}</td>
      <td>
        <Link href={`/profile/${player.username}`} className={styles.player}>
          <Avatar src={player.image_url} width={40} height={40} />
          <span className="truncate">
            {player.username}
            {mine && ' (you)'}
          </span>
          {player.is_online && <span className={styles.online}>Online</span>}
        </Link>
      </td>
      <td>{Math.floor(player.level)}</td>
      <td>{player.wins}</td>
      <td className={styles.wide}>{player.losses}</td>
      <td className={styles.wide}>{winRate(player)}</td>
    </tr>
  );
}

export default function LeaderboardPage() {
  const [tab, setTab] = useState<string>('Everyone');
  const {
    data: board,
    status,
    failed,
  } = usePageData<Leaderboard>(`leaderboard${tab === 'Friends' ? '?scope=friends' : ''}`);

  const players = board?.players ?? [];
  const me = board?.me;
  // The podium holds the real first three, so it is only for the full ranking
  const podium = tab === 'Everyone' && players.length >= 3;
  const meBelow = me && !players.some((player) => player.id === me.id);

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Leaderboard</h1>
        <NavBar options={['Everyone', 'Friends', recordsTab]} setChoosenTab={setTab} />
      </div>
      {tab === recordsTab && <Records />}
      {tab !== recordsTab && failed && <ErrorScreen code={errorFor(status)} />}
      {tab !== recordsTab && !failed && !board && <Loader label="Loading the leaderboard" />}
      {tab !== recordsTab && !failed && board && (
        <>
          {podium && <Podium players={players.slice(0, 3)} />}
          {players.length > 0 ? (
            <section className="panel">
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Rank</th>
                    <th scope="col">Player</th>
                    <th scope="col">Level</th>
                    <th scope="col">Wins</th>
                    <th scope="col" className={styles.wide}>
                      Losses
                    </th>
                    <th scope="col" className={styles.wide}>
                      Win rate
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {players.map((player) => (
                    <Row key={player.id} player={player} mine={player.id === me?.id} />
                  ))}
                  {meBelow && <Row player={me} mine />}
                </tbody>
              </table>
            </section>
          ) : (
            <p className="empty">Nobody has played an online match yet.</p>
          )}
          {!me && (
            <p className="empty">
              You get a rank after your first online match. <Link href="/game">Play one now</Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
