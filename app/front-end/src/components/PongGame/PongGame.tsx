import React, { useState, useEffect, useRef } from 'react';
import { TableColors } from '@/lib/game/tableView';
import listenToKeys, { Side } from '@/lib/game/controls';
import { Motion, OwnPaddle } from '@/lib/game/motion';
import { motionIsReduced } from '@/lib/preferences';
import type { ConnectionInfo, Scores } from '@/lib/game/messages';
import styles from './PongGame.module.css';
import BoardItem from '../BoardItem/BoardItem';
import TableControls from './TableControls';
import createEffects from './effects';
import createTable, { Table } from './table';

interface Player {
  name: string;
  imageUrl: string;
}

interface Props {
  webSocket: WebSocket;
  connectionInfo: ConnectionInfo;
  /** Seat 1, then seat 2. */
  players: Player[];
  scores: Scores;
  /** The camera of a practice match, which is kept in this browser. Other matches use the one of the account. */
  view?: string;
  onView?: (view: string) => void;
  /** The match has a winner. The last point is then shown again, in slow motion. */
  isOver?: boolean;
  onReplayed?: () => void;
}

/* A moment to see the ball out before the replay, and to see it again after. */
const BEFORE_REPLAY_MS = 350;
const AFTER_REPLAY_MS = 250;

const PADDLE_SPEED = 0.1;

const PongGame: React.FC<Props> = ({
  webSocket,
  connectionInfo,
  players,
  scores,
  view,
  onView,
  isOver = false,
  onReplayed,
}: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<Table | null>(null);
  const replayRef = useRef<() => number>(() => 0);
  const isPaused = useRef(false);
  const [colors, setColors] = useState<TableColors>({
    table_color: connectionInfo.table_color,
    ball_color: connectionInfo.ball_color,
    paddle_color: connectionInfo.paddle_color,
  });
  const isPractice = connectionInfo.mode === 'computer' || connectionInfo.mode === 'local';

  useEffect(() => {
    const { current: container } = containerRef;
    if (!container) return;

    // Players always see their own paddle on the right. For seat 2 that means turning the table around.
    const isTurned = connectionInfo.index === 2;
    const factor = isTurned ? -1 : 1;
    const shared = connectionInfo.mode === 'local';
    const sideOf = (seat?: number): Side => ((seat === 1) === !isTurned ? 'right' : 'left');
    const seatOf = (side: Side) => ((side === 'right') === !isTurned ? 1 : 2);

    const motion = new Motion();
    const own: Partial<Record<Side, OwnPaddle>> = { right: new OwnPaddle(), ...(shared && { left: new OwnPaddle() }) };

    const table = createTable(container, {
      colors,
      view: view ?? connectionInfo.table_position,
      from: isPractice ? [0, 25, 0] : [25, 15, 16],
      flightSeconds: isPractice ? 2 : 3,
      onFrame: (seconds, now) => {
        const positions = motion.positions(now);
        const latest = motion.latest();
        if (positions && latest) {
          motion.takeEvents(now).forEach(({ type, x, z, seat, rally = 0 }) => {
            const place = { x: x * factor, z: z * factor };
            if (type === 'serve') {
              own.left?.reset();
              own.right?.reset();
              effects.play({ type });
            } else if (type === 'wall') effects.play({ type, ...place });
            else if (type === 'score') effects.play({ type, ...place, side: sideOf(seat) });
            else effects.play({ type, ...place, side: sideOf(seat), rally });
          });
          table.ball.moveTo(positions.x * factor, positions.z * factor);
          (['left', 'right'] as const).forEach((side) => {
            const index = seatOf(side) === 2 ? 0 : 1;
            // The replay shows where the paddles were
            const paddle = motion.isReplaying ? undefined : own[side];
            const z =
              paddle && motion.isRunning(now)
                ? paddle.update(seconds, now, latest.paddles[index] * factor)
                : paddle?.z ?? positions.paddles[index] * factor;
            table[side].moveTo(z);
          });
        }
        effects.update(seconds);
      },
    });
    const effects = createEffects(table, shared);
    tableRef.current = table;
    replayRef.current = () => {
      const length = motionIsReduced() ? 0 : motion.replay(performance.now());
      if (length) effects.slowMotion();
      return length;
    };

    const send = (message: Record<string, string | number>) => {
      if (webSocket.readyState === WebSocket.OPEN) webSocket.send(JSON.stringify(message));
    };
    const stopListening = listenToKeys({
      shared,
      onMove: (side, direction) => {
        const speed = direction * PADDLE_SPEED;
        own[side]?.move(speed, performance.now());
        const seat = seatOf(side);
        send(direction ? { action: 'paddle_move', seat, speed: speed * factor } : { action: 'paddle_stop', seat });
      },
      onPause: () => send({ action: isPractice && isPaused.current ? 'resume' : 'pause' }),
    });

    const handleMessage = (event: MessageEvent) => {
      const { message } = JSON.parse(event.data);
      if (message.action === 'update') motion.push(message, performance.now());
      else if (message.action === 'pause') isPaused.current = true;
      else if (message.action === 'start_game') isPaused.current = false;
    };
    webSocket.addEventListener('message', handleMessage);

    return () => {
      webSocket.removeEventListener('message', handleMessage);
      stopListening();
      effects.dispose();
      table.dispose();
      tableRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isOver) return;
    let timer = setTimeout(() => {
      timer = setTimeout(() => onReplayed?.(), replayRef.current() + AFTER_REPLAY_MS);
    }, BEFORE_REPLAY_MS);
    return () => clearTimeout(timer);
  }, [isOver]);

  const board = [
    { ...players[0], score: scores.user1 },
    { ...players[1], score: scores.user2 },
  ];
  // Practice is seen from the side, with seat 1 on the right
  if (isPractice) board.reverse();

  return (
    <div className={styles.table}>
      <div className={styles.scoreboard}>
        {board.map(({ name, imageUrl, score }, index) => (
          <BoardItem key={index} championName={name || `Player ${index + 1}`} score={score} imageSrc={imageUrl} />
        ))}
      </div>
      <div className={styles.canvas} ref={containerRef} />
      <TableControls
        colors={colors}
        onColors={(newColors) => {
          setColors(newColors);
          tableRef.current?.paint(newColors);
        }}
        onView={(newView) => {
          tableRef.current?.show(newView);
          onView?.(newView);
        }}
        saveView={!isPractice}
      />
    </div>
  );
};

export default PongGame;
