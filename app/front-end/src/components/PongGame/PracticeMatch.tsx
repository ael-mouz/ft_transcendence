'use client';
import { useEffect, useRef, useState } from 'react';
import Cookies from 'js-cookie';
import { Rally } from '@/components/Loader/Loader';
import TouchControls from '@/components/TouchControls/TouchControls';
import useWebSocket from '@/components/webSoket/WebSocket';
import api from '@/lib/api';
import type { Style } from '@/lib/game/arsenal';
import { getMatchChoice } from '@/lib/game/matchChoice';
import type { MatchResult, Scores } from '@/lib/game/messages';
import { tableViews } from '@/lib/game/tableView';
import styles from '@/app/(app)/game/game.module.css';
import PongGame from './PongGame';
import pauseStyles from './PracticeMatch.module.css';
import { t } from '@/lib/text';

export type ComputerLevel = 'easy' | 'medium' | 'hard';

interface Props {
  /** What to ask the server for. The player's own choice decides the style when it is left out, and the arena. */
  match: { style?: Style } & (
    | { mode: 'computer'; level: ComputerLevel }
    | { mode: 'local'; ball_speed: number; names: [string, string] }
  );
  /** Seat 1, on the right, then seat 2. */
  players: [{ name: string; imageUrl: string }, { name: string; imageUrl: string }];
  /** The id of each seat's character. Without them the server picks two. */
  characters?: [string, string];
  /** Called once the last point was shown again. */
  onEnd: (result: MatchResult, scores: Scores) => void;
}

/* From the side, as the two players of a local match sit. A phone held upright is too narrow for that, so a player
   alone looks along the table there. */
const firstView = (mode: 'computer' | 'local') =>
  mode === 'computer' && window.matchMedia('(max-width: 575px) and (orientation: portrait)').matches
    ? tableViews.vertical
    : tableViews.horizontal;

/* A match against the computer, or between two people at this keyboard. The server runs it, like any other match. */
export default function PracticeMatch({ match, players, characters, onEnd }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [view, setView] = useState<string>(() => Cookies.get('local_table_view') ?? firstView(match.mode));
  const { webSocket, gameState, connectionInfo, scores, result, isLost } = useWebSocket(url);

  useEffect(() => {
    let isCurrent = true;
    setUrl(null);
    setProblem(null);
    const { style, arena } = getMatchChoice();
    const choice = { style, ...(arena && { arena }), ...(characters && { characters }) };
    api<{ id: string; error?: string[] }>('matches', 'POST', { ...choice, ...match }).then(({ ok, data }) => {
      if (!isCurrent) return;
      if (!ok || !data) {
        setProblem(data?.error?.[0] ?? t('practice.notStarted'));
        return;
      }
      const host = process.env.NEXT_PUBLIC_BACKEND_WS_HOST;
      setUrl(`${host}/ws/pingpong/match/${data.id}/?token=${Cookies.get('access')}`);
    });
    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  const [isReplayed, setIsReplayed] = useState(false);
  const hasEnded = useRef(false);
  useEffect(() => {
    if (!result || !isReplayed || hasEnded.current) return;
    hasEnded.current = true;
    onEnd(result, scores);
  }, [result, isReplayed]);

  if (problem || (isLost && !result))
    return (
      <div className={styles.overlay} role="alert">
        <p className={styles.overlayTitle}>{problem ? t('practice.noMatch') : t('practice.lost')}</p>
        <p className={styles.note}>{problem ?? t('practice.lostNote')}</p>
        <div className={styles.actions}>
          <button type="button" className="button" onClick={() => setAttempt((old) => old + 1)}>
            {t('practice.again')}
          </button>
        </div>
      </div>
    );

  const isOnTable = ['start_game', 'pause', 'winner', 'loser'].includes(gameState);
  if (!webSocket || !isOnTable)
    return (
      <div className={`${styles.fill} ${styles.searching}`} role="status">
        <Rally />
        <p className={styles.overlayTitle}>{t('practice.ready')}</p>
      </div>
    );

  return (
    <>
      <PongGame
        webSocket={webSocket}
        connectionInfo={connectionInfo}
        players={players}
        scores={scores}
        view={view}
        onView={(newView) => {
          Cookies.set('local_table_view', newView);
          setView(newView);
        }}
        isOver={result !== null}
        onReplayed={() => setIsReplayed(true)}
      />
      {gameState === 'pause' && (
        <div className={`${styles.overlay} ${pauseStyles.paused}`} role="status">
          <p className={styles.overlayTitle}>{t('practice.paused')}</p>
          <p className={`by-key ${styles.note}`}>{t('practice.pausedKey')}</p>
          <p className={`by-touch ${styles.note}`}>{t('practice.pausedTouch')}</p>
        </div>
      )}
      {!result && (
        <TouchControls
          keys={view === tableViews.horizontal ? 'ArrowUp ArrowDown' : 'ArrowLeft ArrowRight'}
          shared={match.mode === 'local'}
        />
      )}
    </>
  );
}
