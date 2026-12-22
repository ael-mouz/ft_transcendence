'use client';
import { useEffect, useRef, useState } from 'react';
import Cookies from 'js-cookie';
import { Rally } from '@/components/Loader/Loader';
import TouchControls from '@/components/TouchControls/TouchControls';
import useWebSocket from '@/components/webSoket/WebSocket';
import api from '@/lib/api';
import type { MatchResult, Scores } from '@/lib/game/messages';
import { tableViews } from '@/lib/game/tableView';
import styles from '@/app/(app)/game/game.module.css';
import PongGame from './PongGame';
import pauseStyles from './PracticeMatch.module.css';

export type ComputerLevel = 'easy' | 'medium' | 'hard';

interface Props {
  /** What to ask the server for. */
  match: { mode: 'computer'; level: ComputerLevel } | { mode: 'local'; ball_speed: number; names: [string, string] };
  /** Seat 1, on the right, then seat 2. */
  players: [{ name: string; imageUrl: string }, { name: string; imageUrl: string }];
  /** The id of each seat's character. Left out in a classic match. */
  characters?: [string, string];
  /** Called once the last point was shown again. */
  onEnd: (result: MatchResult, scores: Scores) => void;
}

/* A match against the computer, or between two people at this keyboard. The server runs it, like any other match. */
export default function PracticeMatch({ match, players, characters, onEnd }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [view, setView] = useState<string>(() => Cookies.get('local_table_view') ?? tableViews.horizontal);
  const { webSocket, gameState, connectionInfo, scores, result, isLost } = useWebSocket(url);

  useEffect(() => {
    let isCurrent = true;
    setUrl(null);
    setProblem(null);
    api<{ id: string; error?: string[] }>('matches', 'POST', match).then(({ ok, data }) => {
      if (!isCurrent) return;
      if (!ok || !data) {
        setProblem(data?.error?.[0] ?? 'The server could not start the match.');
        return;
      }
      const host = process.env.NEXT_PUBLIC_BACKEND_WS_HOST;
      setUrl(`${host}/ws/pingpong/match/${data.id}/?token=${Cookies.get('access')}`);
    });
    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  useEffect(() => {
    if (!webSocket || !characters) return;
    const choose = () =>
      characters.slice(0, match.mode === 'local' ? 2 : 1).forEach((character, index) => {
        webSocket.send(JSON.stringify({ action: 'choose', seat: index + 1, character }));
      });
    if (webSocket.readyState === WebSocket.OPEN) choose();
    else webSocket.addEventListener('open', choose, { once: true });
    return () => webSocket.removeEventListener('open', choose);
  }, [webSocket]);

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
        <p className={styles.overlayTitle}>{problem ? 'No match' : 'Connection lost'}</p>
        <p className={styles.note}>{problem ?? 'The match stopped because the server was out of reach.'}</p>
        <div className={styles.actions}>
          <button type="button" className="button" onClick={() => setAttempt((old) => old + 1)}>
            Start again
          </button>
        </div>
      </div>
    );

  const isOnTable = ['start_game', 'pause', 'winner', 'loser'].includes(gameState);
  if (!webSocket || !isOnTable)
    return (
      <div className={`${styles.fill} ${styles.searching}`} role="status">
        <Rally />
        <p className={styles.overlayTitle}>Get ready</p>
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
          <p className={styles.overlayTitle}>Paused</p>
          <p className={styles.note}>Press Space or the pause button to go on.</p>
        </div>
      )}
      {match.mode === 'computer' && !result && (
        <TouchControls keys={view === tableViews.horizontal ? 'ArrowUp ArrowDown' : 'ArrowLeft ArrowRight'} />
      )}
    </>
  );
}
