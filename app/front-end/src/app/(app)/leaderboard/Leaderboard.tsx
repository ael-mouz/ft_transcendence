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
import { formatShare } from '@/lib/stats';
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

interface Board {
  players: Player[];
  me: Player | null;
}

const tabs = ['everyone', 'friends', 'records'] as const;
type Tab = (typeof tabs)[number];
const tabName = (tab: Tab) => (tab === 'records' ? t('stats.platform.tab') : t(`leaderboard.${tab}`));

const winRate = ({ wins, played }: Player) => formatShare(Math.round((wins / played) * 100));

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
              {t('leaderboard.summary', { level: Math.floor(player.level), count: player.wins })}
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
          <span className="truncate">{mine ? t('common.isYou', { name: player.username }) : player.username}</span>
          {player.is_online && <span className={styles.online}>{t('common.online')}</span>}
        </Link>
      </td>
      <td>{Math.floor(player.level)}</td>
      <td>{player.wins}</td>
      <td className={styles.wide}>{player.losses}</td>
      <td className={styles.wide}>{winRate(player)}</td>
    </tr>
  );
}

export default function Leaderboard() {
  const [tab, setTab] = useState<Tab>('everyone');
  const { data: board, status, failed } = usePageData<Board>(`leaderboard${tab === 'friends' ? '?scope=friends' : ''}`);

  const players = board?.players ?? [];
  const me = board?.me;
  // The podium holds the real first three, so it is only for the full ranking
  const podium = tab === 'everyone' && players.length >= 3;
  const meBelow = me && !players.some((player) => player.id === me.id);

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">{t('leaderboard.title')}</h1>
        <NavBar tabs={tabs} label={tabName} onChange={setTab} />
      </div>
      {tab === 'records' && <Records />}
      {tab !== 'records' && failed && <ErrorScreen code={errorFor(status)} />}
      {tab !== 'records' && !failed && !board && <Loader label={t('leaderboard.loading')} />}
      {tab !== 'records' && !failed && board && (
        <>
          {podium && <Podium players={players.slice(0, 3)} />}
          {players.length > 0 ? (
            <section className="panel">
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">{t('leaderboard.rank')}</th>
                    <th scope="col">{t('leaderboard.player')}</th>
                    <th scope="col">{t('leaderboard.level')}</th>
                    <th scope="col">{t('leaderboard.wins')}</th>
                    <th scope="col" className={styles.wide}>
                      {t('leaderboard.losses')}
                    </th>
                    <th scope="col" className={styles.wide}>
                      {t('leaderboard.rate')}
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
            <p className="empty">{t('leaderboard.empty')}</p>
          )}
          {!me && (
            <p className="empty">
              {t('leaderboard.unranked')} <Link href="/game">{t('leaderboard.playNow')}</Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
