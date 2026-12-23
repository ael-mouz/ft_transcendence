'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Crest from '@/components/Crest/Crest';
import { Rally } from '@/components/Loader/Loader';
import { arenaText } from '@/lib/game/arsenal';
import { playSound } from '@/lib/sound';
import { t } from '@/lib/text';
import { colorOf } from '@/lib/trails/looks';
import type { MatchEnd, Queue, Setup } from '@/lib/trails/types';
import useTrails from '@/lib/trails/useTrails';
import game from '@/app/(app)/game/game.module.css';
import Arena from './Arena';
import Change from './Change';
import Room from './Room';
import styles from './Play.module.css';

const HOME = '/game/trails';
/* Alone for this long, the player hears about the computer. */
const LONG_WAIT = 10;

/* Everything between "Find a match" and the result. "query" is the address of the page: what to play. */
export default function Play({ query }: { query: string }) {
  const router = useRouter();
  const match = useTrails(query);
  const { phase, setup, queue, room, round, roundResult, end, problem, isPaused, send, restart } = match;

  const colors = useMemo(() => {
    const seats = setup?.players.map(({ seat }) => seat) ?? [];
    return Object.fromEntries(seats.map((seat) => [seat, colorOf(seat, setup?.you ?? [], seats)]));
  }, [setup]);

  if (phase === 'lost')
    return (
      <div className={`${game.arena} ${styles.screen}`} role="alert">
        <div className={game.searching}>
          <p className={styles.title}>{t('trails.end.lostTitle')}</p>
          <p className={game.note}>{problem ? `${problem}.`.replace('..', '.') : t('trails.end.lost')}</p>
          <div className={game.actions}>
            {/* A room that is closed stays closed */}
            {!new URLSearchParams(query).has('room') && (
              <button type="button" className="button" onClick={restart}>
                {t('trails.end.retry')}
              </button>
            )}
            <Link href={HOME} className="button quiet">
              {t('trails.back')}
            </Link>
          </div>
        </div>
      </div>
    );

  if (phase === 'room' && room) return <Room room={room} send={send} />;

  if (!setup)
    return (
      <div className={game.arena}>
        <div className={game.searching}>
          <Rally />
          <Searching queue={phase === 'queue' ? queue : null} />
        </div>
      </div>
    );

  if (phase === 'intro') return <Intro setup={setup} colors={colors} />;

  const nameOf = (seat: number) => setup.players.find((player) => player.seat === seat)?.name ?? '';
  const isPractice = setup.mode === 'computer' || setup.mode === 'local';

  return (
    <div className={styles.match}>
      <Arena match={match} setup={setup} colors={colors} />
      {phase === 'countdown' && round && (
        <Countdown key={round.number} number={round.number} seconds={round.seconds} target={setup.target} />
      )}
      {phase === 'roundOver' && roundResult && !roundResult.is_last && (
        <div className={styles.banner} role="status">
          {roundResult.winner === null
            ? t('trails.play.draw')
            : t('trails.play.roundTo', { name: nameOf(roundResult.winner) })}
        </div>
      )}
      {isPaused && phase === 'riding' && (
        <div className={game.overlay} role="status">
          <p className={styles.title}>{t('trails.play.paused')}</p>
          <p className={game.note}>{t('trails.play.pausedNote')}</p>
          <div className={game.actions}>
            <button type="button" className="button" onClick={() => send({ action: 'resume' })}>
              {t('trails.play.resume')}
            </button>
            <Link href={HOME} className="button quiet">
              {t('trails.play.leave')}
            </Link>
          </div>
        </div>
      )}
      {end ? (
        <Result
          end={end}
          setup={setup}
          colors={colors}
          onAgain={() => (setup.mode === 'private' ? router.push('/game?mode=trails') : restart())}
        />
      ) : (
        <Leave
          isPractice={isPractice}
          onLeave={() => {
            send({ action: 'leave' });
            router.push(HOME);
          }}
        />
      )}
    </div>
  );
}

function Searching({ queue }: { queue: Queue | null }) {
  if (!queue)
    return (
      <p className={styles.title} role="status">
        {t('trails.play.connecting')}
      </p>
    );
  const isFound = queue.found > 1;
  return (
    <>
      <p className={styles.title} role="status">
        {isFound ? t('trails.queue.found', { count: queue.found }) : t('trails.queue.title')}
      </p>
      {isFound && <p className={game.note}>{t('trails.queue.starts', { seconds: queue.seconds ?? 0 })}</p>}
      {!isFound && queue.waited >= LONG_WAIT && <p className={game.note}>{t('trails.queue.alone')}</p>}
      <div className={game.actions}>
        {!isFound && queue.waited >= LONG_WAIT && (
          <Link href={`${HOME}/play?mode=computer`} className="button">
            {t('trails.queue.practice')}
          </Link>
        )}
        <Link href={HOME} className="button quiet">
          {t('trails.queue.cancel')}
        </Link>
      </div>
    </>
  );
}

function Intro({ setup, colors }: { setup: Setup; colors: Record<number, string> }) {
  return (
    <div className={styles.intro}>
      <ol className={styles.riders}>
        {setup.players.map((player) => (
          <li key={player.seat} style={{ '--rider': colors[player.seat] } as React.CSSProperties}>
            <Crest src={player.image_url} gold={false} className={styles.crest} />
            <strong className="truncate">{player.name}</strong>
            {setup.mode === 'online' && player.tier && (
              <span className="honor">
                {t(`trails.tier.${player.tier}`)} {player.rating}
              </span>
            )}
          </li>
        ))}
      </ol>
      <p className={styles.title}>{arenaText(setup.arena).name}</p>
      <p className={game.note}>
        {setup.style === 'arcade' ? t(`trails.arena.${setup.arena}`) : t('trails.style.classic')}
      </p>
    </div>
  );
}

function Countdown({ number, seconds, target }: { number: number; seconds: number; target: number }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    playSound('count');
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  return (
    <div className={styles.countdown} role="status">
      <p>{t('trails.play.round', { number })}</p>
      <strong key={left} aria-live="off">
        {Math.max(left, 1)}
      </strong>
      <p>{t('trails.play.go', { target })}</p>
    </div>
  );
}

/* Practice stops at once. Others are waiting in a real match, so it asks first. */
function Leave({ isPractice, onLeave }: { isPractice: boolean; onLeave: () => void }) {
  const [isAsking, setIsAsking] = useState(false);
  if (isAsking)
    return (
      <div className={styles.leave}>
        <span>{t('trails.play.giveUpSure')}</span>
        <button type="button" className="button small" onClick={onLeave}>
          {t('trails.play.giveUpYes')}
        </button>
        <button type="button" className="button quiet small" onClick={() => setIsAsking(false)}>
          {t('trails.play.giveUpNo')}
        </button>
      </div>
    );
  return (
    <div className={styles.leave}>
      <button type="button" className="button quiet small" onClick={isPractice ? onLeave : () => setIsAsking(true)}>
        {t(isPractice ? 'trails.play.leave' : 'trails.play.giveUp')}
      </button>
    </div>
  );
}

interface ResultProps {
  end: MatchEnd;
  setup: Setup;
  colors: Record<number, string>;
  onAgain: () => void;
}

function Result({ end, setup, colors, onAgain }: ResultProps) {
  const winner = setup.players.find(({ seat }) => seat === end.winner);
  const isLocal = setup.mode === 'local';
  const won = setup.you.includes(end.winner);
  const isRanked = Object.keys(end.ratings).length > 0;

  return (
    <div className={`${game.overlay} ${styles.result}`}>
      <p className={`${styles.title} ${won ? game.victory : game.defeat}`} role="status">
        {isLocal ? winner?.name : t(won ? 'trails.end.victory' : 'trails.end.defeat')}
      </p>
      {end.forfeit && <p className={game.note}>{t('trails.end.forfeit')}</p>}
      <table className={styles.places}>
        <thead>
          <tr>
            <th scope="col">{t('trails.end.place')}</th>
            <th scope="col">{t('trails.end.rider')}</th>
            <th scope="col">{t('trails.end.rounds')}</th>
            <th scope="col">{t('trails.end.takedowns')}</th>
            {isRanked && <th scope="col">{t('trails.end.rating')}</th>}
          </tr>
        </thead>
        <tbody>
          {end.placing.map((seat, index) => {
            const rating = end.ratings[seat];
            return (
              <tr key={seat}>
                <td className={index === 0 ? 'honor' : undefined}>{index + 1}</td>
                <td>
                  <span className={styles.name} style={{ '--rider': colors[seat] } as React.CSSProperties}>
                    {setup.players.find((player) => player.seat === seat)?.name}
                    {!isLocal && setup.you.includes(seat) && ` (${t('trails.you')})`}
                  </span>
                </td>
                <td>{end.scores[seat]}</td>
                <td>{end.riders[seat].takedowns}</td>
                {isRanked && <td>{rating && <Change before={rating[0]} after={rating[1]} />}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className={game.actions}>
        <button type="button" className="button" onClick={onAgain}>
          {t('trails.end.again')}
        </button>
        {end.record_id && (
          <Link href={`${HOME}/match/${end.record_id}`} className="button quiet">
            {t('trails.end.details')}
          </Link>
        )}
        <Link href={HOME} className="button quiet">
          {t('trails.back')}
        </Link>
      </div>
    </div>
  );
}
