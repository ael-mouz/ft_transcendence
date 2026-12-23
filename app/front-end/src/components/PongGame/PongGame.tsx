import React, { useState, useEffect, useRef } from 'react';
import { TableColors } from '@/lib/game/tableView';
import listenToKeys, { Side, attackKeys } from '@/lib/game/controls';
import { EffectId, ICE_GRIP } from '@/lib/game/arsenal';
import { Arcade, Motion, OwnPaddle } from '@/lib/game/motion';
import createBallGuide from '@/lib/game/ballGuide';
import { announce } from '@/lib/announce';
import { motionIsReduced } from '@/lib/preferences';
import { t } from '@/lib/text';
import type { ConnectionInfo, Scores } from '@/lib/game/messages';
import styles from './PongGame.module.css';
import BoardItem from '../BoardItem/BoardItem';
import createArcade from './arcade';
import ArenaRule from './ArenaRule';
import Energy from './Energy';
import TableControls from './TableControls';
import createEffects from './effects';
import createTable, { Table } from './table';
import { writtenName } from '@/lib/serverWords';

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
/* How far from the middle the paddles stand. */
const PADDLE_OUT = 4.8;
const WALL = 2.45;

/* The same numbers as in game/engine/arsenal.py, so that the player's own paddle moves like the server's. */
const paces: Partial<Record<EffectId, number>> = { slow: 0.65, stasis: 0.35, crossed: -1 };
const paceOf = (effects: EffectId[]) => effects.reduce((pace, effect) => pace * (paces[effect] ?? 1), 1);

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
  const { arena, style, characters } = connectionInfo;
  // Drawn by React, so it only holds what rarely changes. The table reads the rest at every picture.
  const [powers, setPowers] = useState<Pick<Arcade, 'energy' | 'effects' | 'armed'> | null>(null);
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
    const isIcy = style === 'arcade' && arena === 'frosthollow';
    const createPaddle = () => new OwnPaddle(isIcy ? ICE_GRIP : 0);
    const own: Partial<Record<Side, OwnPaddle>> = { right: createPaddle(), ...(shared && { left: createPaddle() }) };
    let shownPowers = '';
    const guide = createBallGuide();

    const table = createTable(container, {
      colors,
      arena,
      view: view ?? connectionInfo.table_position,
      from: isPractice ? [0, 25, 0] : [25, 15, 16],
      flightSeconds: isPractice ? 2 : 3,
      onFrame: (seconds, now) => {
        const positions = motion.positions(now);
        const latest = motion.latest();
        if (positions && latest) {
          motion.takeEvents(now).forEach(({ type, x, z, seat, kind, rally = 0 }) => {
            const place = { x: x * factor, z: z * factor };
            arcade?.play({ type, ...place, kind, side: seat ? sideOf(seat) : undefined });
            if (type === 'serve') {
              own.left?.reset();
              own.right?.reset();
              effects.play({ type });
            } else if (type === 'wall') effects.play({ type, ...place });
            else if (type === 'score' || type === 'hit') {
              const side = sideOf(seat);
              const towards: [number, number] = [place.x > 0 ? -1 : 1, 0];
              // Two people at one keyboard both see and hear a point won
              if (type === 'score') effects.play({ type, ...place, isGood: shared || side === 'right', towards });
              else effects.play({ type, ...place, color: table[side].mesh.material.color, towards, rally });
            }
          });
          if (positions.arcade) {
            const { energy, effects, armed } = positions.arcade;
            const powers = { energy, effects, armed };
            const text = JSON.stringify(powers);
            if (text !== shownPowers) setPowers(powers);
            shownPowers = text;
          }
          table.ball.moveTo(positions.x * factor, positions.z * factor);
          (['left', 'right'] as const).forEach((side) => {
            const index = seatOf(side) === 2 ? 0 : 1;
            // The replay shows where the paddles were
            const paddle = motion.isReplaying ? undefined : own[side];
            if (latest.arcade) {
              const { lengths, effects } = latest.arcade;
              paddle?.change(lengths[index], paceOf(effects[index]));
            }
            const z =
              paddle && motion.isRunning(now)
                ? paddle.update(seconds, now, latest.paddles[index] * factor)
                : paddle?.z ?? positions.paddles[index] * factor;
            table[side].moveTo(z);
          });
          // Two people at one keyboard would hear the same tones for different paddles
          if (!shared && !motion.isReplaying && motion.isRunning(now) && !positions.arcade?.is_hidden)
            guide(now, {
              ball: { x: positions.x * factor, z: positions.z * factor },
              speed: { x: latest.ball_velocity_x * factor, z: latest.ball_velocity_z * factor },
              paddle: {
                z: table.right.mesh.position.z,
                length: latest.arcade?.lengths[seatOf('right') === 2 ? 0 : 1] ?? 1,
              },
              reach: PADDLE_OUT,
              width: WALL,
              hasWalls: true,
            });
          if (positions.arcade) arcade?.show(positions.arcade, seconds, isTurned);
        }
        effects.update(seconds);
      },
    });
    const effects = createEffects(table);
    const arcade = style === 'arcade' ? createArcade(table, arena) : null;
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
        own[side]?.move(speed);
        const seat = seatOf(side);
        send(direction ? { action: 'paddle_move', seat, speed: speed * factor } : { action: 'paddle_stop', seat });
      },
      onAttack: (side) => send({ action: 'attack', seat: seatOf(side) }),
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
      arcade?.dispose();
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

  const isLocal = connectionInfo.mode === 'local';
  const nameOf = (seat: number) => players[seat - 1].name || `Player ${seat}`;

  // What the scoreboard shows, for players who can't see it
  useEffect(() => {
    announce(t('access.match.start', { one: nameOf(1), two: nameOf(2) }));
    if (!isLocal) announce(t(style === 'arcade' ? 'access.match.keysArcade' : 'access.match.keys'));
  }, []);
  const lastScores = useRef(scores);
  useEffect(() => {
    const { user1, user2 } = lastScores.current;
    lastScores.current = scores;
    if (scores.user1 + scores.user2 <= user1 + user2) return;
    announce(
      t('access.match.point', {
        name: nameOf(scores.user1 > user1 ? 1 : 2),
        one: nameOf(1),
        first: scores.user1,
        two: nameOf(2),
        second: scores.user2,
      }),
    );
  }, [scores]);

  const floatOf = (seat: number): 'center' | 'left' | 'right' => (!isLocal ? 'center' : seat === 2 ? 'left' : 'right');
  const board = [scores.user1, scores.user2].map((score, index) => {
    const seat = index + 1;
    const isMine = isLocal || connectionInfo.index === seat;
    // The server lists the left player first, who is seat 2
    const list = 1 - index;
    return {
      ...players[index],
      score,
      seat,
      energy: powers && {
        character: characters[index],
        energy: powers.energy[list],
        effects: [...powers.effects[list], ...powers.armed[list]],
        floats: isMine ? floatOf(seat) : undefined,
        attackKey: isMine ? attackKeys[isLocal && seat === 2 ? 'left' : 'right'] : undefined,
      },
    };
  });
  // Practice is seen from the side, with seat 1 on the right
  if (isPractice) board.reverse();

  return (
    <div className={styles.table} dir="ltr">
      <div className={styles.scoreboard}>
        {board.map(({ name, imageUrl, score, seat }) => (
          <BoardItem
            key={seat}
            championName={writtenName(name) || t('common.playerNumber', { number: seat })}
            score={score}
            imageSrc={imageUrl}
          />
        ))}
        {board.map(({ seat, energy }) => energy && <Energy key={`energy-${seat}`} {...energy} />)}
      </div>
      {style === 'arcade' && <ArenaRule arena={arena} />}
      <div className={styles.canvas} ref={containerRef} role="img" aria-label={t('access.match.table')} />
      <TableControls
        colors={colors}
        hasTableColor={arena === 'court'}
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
