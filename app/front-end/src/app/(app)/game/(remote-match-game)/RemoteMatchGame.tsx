'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Cookies from 'js-cookie';
import Crest from '@/components/Crest/Crest';
import { Rally } from '@/components/Loader/Loader';
import MatchStage, { fightersOf } from '@/components/MatchScreens/MatchStage';
import RematchButton from '@/components/MatchScreens/RematchButton';
import useWebSocket from '@/components/webSoket/WebSocket';
import { matchChoiceQuery } from '@/lib/game/matchChoice';
import { formatDuration } from '@/lib/stats';
import { t } from '@/lib/text';
import styles from '@/app/(app)/game/game.module.css';

/** An online match, or a private one when the address has a room. */
export default function RemoteMatchGame() {
  const room = useSearchParams().get('room');
  // Looking for another opponent starts everything over
  const [search, setSearch] = useState(0);
  return <Match key={`${room} ${search}`} room={room} onSearch={() => setSearch((old) => old + 1)} />;
}

function Match({ room, onSearch }: { room: string | null; onSearch: () => void }) {
  const [url] = useState(
    () =>
      `${process.env.NEXT_PUBLIC_BACKEND_WS_HOST}/ws/pingpong/?token=${Cookies.get('access')}&private=${room !== null}&room=${room}&${matchChoiceQuery()}`,
  );
  const { webSocket, isLost, ...match } = useWebSocket(url);
  const { gameState, connectionInfo, result, rematch } = match;

  // A rematch has a room of its own, and a reload has to find it
  useEffect(() => {
    if (connectionInfo.mode === 'private' && connectionInfo.roomName)
      window.history.replaceState(null, '', `/game/RemoteMatchGame/?room=${connectionInfo.roomName}`);
  }, [connectionInfo.roomName]);

  if (gameState === 'lobby')
    return (
      <Queue isPrivate={room !== null} wasRequeued={match.wasRequeued}>
        <Crest className={styles.waiting} src={connectionInfo.user_image} level={connectionInfo.level ?? undefined} />
      </Queue>
    );

  if (gameState === 'missed')
    return (
      <div className={`${styles.fill} ${styles.searching} ${styles.still}`} role="alert">
        <p className={styles.overlayTitle}>{t('match.found.missedTitle')}</p>
        <p className={styles.note}>{t('match.found.missed')}</p>
        <div className={styles.actions}>
          <button type="button" className="button" onClick={onSearch}>
            {t('match.found.again')}
          </button>
          <Link href="/game" className="button quiet">
            {t('match.found.back')}
          </Link>
        </div>
      </div>
    );

  return (
    <div className={styles.arena}>
      <MatchStage
        match={match}
        webSocket={webSocket}
        actions={
          <>
            <RematchButton
              rematch={isLost ? { ...rematch, isPossible: false } : rematch}
              seat={connectionInfo.index}
              rival={fightersOf(match)[1].name}
              onAsk={() => webSocket?.send(JSON.stringify({ action: 'rematch' }))}
            />
            {room === null && (
              <button type="button" className="button quiet" onClick={onSearch}>
                {t('match.result.newMatch')}
              </button>
            )}
            {result?.recordId && (
              <Link href={`/match/${result.recordId}`} className="button quiet">
                {t('stats.match.summary')}
              </Link>
            )}
            {/* A party meets again where it started */}
            <Link href={room === null ? '/dashboard' : '/game'} className="button quiet">
              {t(room === null ? 'match.result.home' : 'lobby.back')}
            </Link>
          </>
        }
      />
    </div>
  );
}

const LONG_WAIT = 10;

function Queue({
  isPrivate,
  wasRequeued,
  children,
}: {
  isPrivate: boolean;
  wasRequeued: boolean;
  children: React.ReactNode;
}) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((old) => old + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const isLong = seconds >= LONG_WAIT;
  const note = isPrivate
    ? isLong && t('match.friendTold')
    : isLong
      ? t('match.nobody')
      : wasRequeued && t('match.requeued');

  return (
    <div className={styles.arena}>
      <div className={styles.searching}>
        {children}
        <Rally />
        <p className={styles.overlayTitle} role="status">
          {t(isPrivate ? 'match.waiting' : 'match.searching')}
        </p>
        {!isPrivate && <p className={styles.note}>{t('match.waited', { time: formatDuration(seconds) })}</p>}
        {note && <p className={styles.note}>{note}</p>}
        <div className={styles.actions}>
          {isLong && !isPrivate && (
            <Link href="/game/Computer" className="button">
              {t('match.playComputer')}
            </Link>
          )}
          <Link href="/game" className="button quiet">
            {t('match.leaveQueue')}
          </Link>
        </div>
      </div>
    </div>
  );
}
