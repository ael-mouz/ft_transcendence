'use client';
import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-toastify';
import Avatar from '@/components/Avatar/Avatar';
import Crest from '@/components/Crest/Crest';
import ErrorScreen from '@/components/ErrorScreen/ErrorScreen';
import Loader from '@/components/Loader/Loader';
import History from '@/components/Trails/History';
import Setup from '@/components/Trails/Setup';
import api from '@/lib/api';
import { errorFor } from '@/lib/errors';
import { orbs, orbText } from '@/lib/game/arsenal';
import usePageData from '@/lib/pageData';
import { formatDuration, formatNumber } from '@/lib/stats';
import { t } from '@/lib/text';
import type { Leaderboard, Orb, PlayerSummary, SavedMatch, Standing } from '@/lib/trails/types';
import styles from './trails.module.css';

const PAGE_LENGTH = 20;
const orbKinds: Orb[] = ['shield', 'rush', 'slow', 'shrink'];

export default function TrailsPage() {
  const { data: me, status, failed } = usePageData<PlayerSummary>('trails/me');
  const { data: board } = usePageData<Leaderboard>('trails/leaderboard');

  if (failed) return <ErrorScreen code={errorFor(status)} />;
  if (!me) return <Loader size="page" label={t('trails.loading')} />;

  return (
    <div className="page">
      <header className={styles.hero}>
        <div className={styles.pitch}>
          <h1>{t('trails.name')}</h1>
          <p>{t('trails.intro')}</p>
          <Link href="/game/trails/play?mode=online" className="button hero" data-sound="confirm">
            {t('trails.find')}
          </Link>
        </div>
        <Rank me={me} />
      </header>

      <div className={styles.grid}>
        <Setup />
        <Guide />
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">{t('trails.history.title')}</h2>
          </div>
          <OlderMatches me={me} />
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">{t('trails.board.title')}</h2>
          </div>
          {board && <Board board={board} />}
        </section>
      </div>
    </div>
  );
}

function Rank({ me }: { me: PlayerSummary }) {
  const { rating, totals } = me;
  return (
    <div className={styles.rank}>
      <Crest src={me.image_url} gold={!!rating} className={styles.crest} />
      <div>
        {rating ? (
          <>
            <p className={`honor ${styles.tier}`}>{t(`trails.tier.${rating.tier}`)}</p>
            <p>
              {t('trails.rank.rating', { rating: rating.rating })}, {t('trails.rank.place', { place: rating.position })}
            </p>
          </>
        ) : (
          <p>{t('trails.rank.none')}</p>
        )}
        {(rating || totals.seconds > 0) && (
          <dl className={styles.figures}>
            {rating && <Figure label={t('trails.rank.played')} value={formatNumber(rating.played)} />}
            {rating && <Figure label={t('trails.rank.wins')} value={formatNumber(rating.wins)} />}
            <Figure label={t('trails.rank.takedowns')} value={formatNumber(totals.takedowns)} />
            <Figure label={t('trails.rank.time')} value={formatDuration(totals.seconds)} />
          </dl>
        )}
      </div>
    </div>
  );
}

const Figure = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt>{label}</dt>
    <dd>{value}</dd>
  </div>
);

function Guide() {
  const or = ` ${t('trails.guide.or')} `;
  return (
    <section className={`panel ${styles.guide}`}>
      <div className="panel-head">
        <h2 className="panel-title">{t('trails.guide.title')}</h2>
      </div>
      <p>{t('trails.guide.rules')}</p>
      <dl className={styles.keys}>
        <div>
          <dt>{t('trails.guide.turn')}</dt>
          <dd className="by-key">
            <kbd>↑</kbd> <kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd>
            {or}
            <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>
          </dd>
          <dd className="by-touch">{t('trails.guide.turnTouch')}</dd>
        </div>
        <div>
          <dt>{t('trails.guide.boost')}</dt>
          <dd className="by-key">
            {t('trails.guide.hold')} <kbd>{t('common.space')}</kbd>
            {or}
            <kbd>{t('common.enter')}</kbd>
          </dd>
          <dd className="by-touch">{t('trails.guide.boostTouch')}</dd>
        </div>
        <div className="by-key">
          <dt>{t('trails.guide.pause')}</dt>
          <dd>
            <kbd>P</kbd>
          </dd>
        </div>
      </dl>
      <p className="by-key">{t('trails.guide.second')}</p>
      <p className="by-touch">{t('trails.guide.secondTouch')}</p>
      <p>{t('trails.guide.energy')}</p>
      <h3>{t('trails.guide.orbs')}</h3>
      <ul className={styles.orbs}>
        {orbKinds.map((orb) => (
          <li key={orb}>
            <svg viewBox="0 0 24 24" fill={orbs[orb].color} aria-hidden>
              <path d={orbs[orb].icon} fillRule="evenodd" />
            </svg>
            <span>
              <strong>{orbText(orb).name}</strong> {t(`trails.orb.${orb}`)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OlderMatches({ me }: { me: PlayerSummary }) {
  const [older, setOlder] = useState<SavedMatch[]>([]);
  const [isDone, setIsDone] = useState(me.matches.length < PAGE_LENGTH);
  const matches = [...me.matches, ...older.filter(({ id }) => !me.matches.some((match) => match.id === id))];

  const load = async () => {
    const last = matches[matches.length - 1].id;
    const { ok, data } = await api<{ matches: SavedMatch[] }>(`trails/me/matches?before=${last}`);
    if (!ok || !data) {
      toast.error(t('error.offline.message'));
      return;
    }
    setOlder((known) => [...known, ...data.matches]);
    setIsDone(data.matches.length < PAGE_LENGTH);
  };

  return (
    <div className={styles.history}>
      <History matches={matches} username={me.username} />
      {!isDone && (
        <button type="button" className="button quiet small" onClick={load}>
          {t('trails.history.more')}
        </button>
      )}
    </div>
  );
}

function Board({ board: { players, me } }: { board: Leaderboard }) {
  if (!players.length) return <p className="empty">{t('trails.board.empty')}</p>;
  const isListed = players.some((player) => player.username === me?.username);
  return (
    <table className={styles.board}>
      <thead>
        <tr>
          <th scope="col">{t('trails.board.position')}</th>
          <th scope="col">{t('trails.board.player')}</th>
          <th scope="col">{t('trails.board.rating')}</th>
          <th scope="col">{t('trails.board.wins')}</th>
        </tr>
      </thead>
      <tbody>
        {players.map((player) => (
          <Row key={player.username} player={player} mine={player.username === me?.username} />
        ))}
        {me && !isListed && <Row player={me} mine />}
      </tbody>
    </table>
  );
}

const Row = ({ player, mine }: { player: Standing; mine: boolean }) => (
  <tr className={mine ? styles.mine : undefined}>
    <td>{player.position}</td>
    <td>
      <Link href={`/profile/${player.username}`} className={styles.player}>
        <Avatar src={player.image_url} width={32} height={32} className={styles.portrait} />
        <span className="truncate">
          {player.username}
          {mine && ` (${t('trails.you')})`}
        </span>
      </Link>
    </td>
    <td>
      <span className="honor">{player.rating}</span>{' '}
      <span className={styles.tierName}>{t(`trails.tier.${player.tier}`)}</span>
    </td>
    <td>{player.wins}</td>
  </tr>
);
