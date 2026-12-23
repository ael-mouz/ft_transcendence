'use client';
import { Fragment, useEffect, useRef, useState } from 'react';
import { IoFlash, IoPause } from 'react-icons/io5';
import Avatar from '@/components/Avatar/Avatar';
import { orbs, orbText } from '@/lib/game/arsenal';
import { announce } from '@/lib/announce';
import { playSound } from '@/lib/sound';
import { t } from '@/lib/text';
import listen from '@/lib/trails/controls';
import type { Orb, Setup } from '@/lib/trails/types';
import type useTrails from '@/lib/trails/useTrails';
import createScene from './scene';
import styles from './Arena.module.css';

interface Props {
  match: ReturnType<typeof useTrails>;
  setup: Setup;
  /** By seat. */
  colors: Record<number, string>;
}

interface Notice {
  orb: Orb;
  text: string;
}

const NOTICE_MS = 2200;

/* The match itself: the riders on top, the arena, and the energy of whoever plays here. */
export default function Arena({ match, setup, colors }: Props) {
  const { send, watch, scores, isPaused } = match;
  const container = useRef<HTMLDivElement>(null);
  const meters = useRef<Record<number, HTMLSpanElement | null>>({});
  const paused = useRef(isPaused);
  paused.current = isPaused;
  const [out, setOut] = useState<number[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const isPractice = setup.mode === 'computer' || setup.mode === 'local';
  const { you } = setup;

  const togglePause = () => isPractice && send({ action: paused.current ? 'resume' : 'pause' });

  useEffect(() => {
    if (!container.current) return;
    const scene = createScene(container.current, { setup, colors });
    const nameOf = (seat: number) => setup.players.find((player) => player.seat === seat)?.name ?? '';

    const stopWatching = watch((message) => {
      message.riders.forEach(({ seat, energy, boost }) => {
        const meter = meters.current[seat];
        if (!meter) return;
        meter.style.transform = `scaleX(${energy / 100})`;
        meter.dataset.boost = String(boost);
      });
      if (message.action === 'round') {
        setOut(message.riders.filter(({ alive }) => !alive).map(({ seat }) => seat));
        setNotice(null);
        scene.start(message);
        return;
      }
      if (message.step === 1) playSound('serve');
      scene.step(message);
      message.events.forEach((event) => {
        if (event.type === 'crash') {
          setOut((old) => [...old, event.seat]);
          announce(t('access.match.out', { name: nameOf(event.seat) }));
          playSound('wall', you.includes(event.seat) ? 0.7 : 1);
        } else if (event.type === 'shield') playSound('hit');
        else {
          const mine = you.includes(event.seat);
          if (mine) {
            playSound('success');
            setNotice({ orb: event.orb, text: `${orbText(event.orb).name}. ${t(`trails.orb.${event.orb}`)}` });
          } else if (event.orb === 'slow' || event.orb === 'shrink') {
            playSound('conceded');
            const key = event.orb === 'slow' ? 'trails.play.slowed' : 'trails.play.shrunk';
            setNotice({ orb: event.orb, text: t(key, { name: nameOf(event.seat) }) });
          }
        }
      });
    });
    const stopListening = listen({
      seats: you,
      field: container.current,
      isTurned: scene.isTurned,
      onTurn: (seat, direction) => send({ action: 'turn', seat, direction }),
      onBoost: (seat, on) => send({ action: 'boost', seat, on }),
      onPause: togglePause,
    });
    return () => {
      stopWatching();
      stopListening();
      scene.dispose();
    };
  }, [setup]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const boost = (seat: number, on: boolean) => () => send({ action: 'boost', seat, on });

  return (
    <div className={styles.match} dir="ltr">
      <ol className={styles.board}>
        {setup.players.map(({ seat, name, image_url }) => (
          <li
            key={seat}
            className={out.includes(seat) ? styles.out : undefined}
            style={{ '--rider': colors[seat] } as React.CSSProperties}
          >
            <Avatar src={image_url} width={34} height={34} className={styles.portrait} />
            <span className={styles.who}>
              <strong className="truncate">{name}</strong>
              {out.includes(seat) ? (
                <span className={styles.status}>{t('trails.play.out')}</span>
              ) : (
                <span
                  className={styles.wins}
                  role="img"
                  aria-label={`${t('trails.end.rounds')}: ${scores[seat]} / ${setup.target}`}
                >
                  {Array.from({ length: setup.target }, (_, index) => (
                    <i key={index} className={index < scores[seat] ? styles.won : undefined} />
                  ))}
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>

      <div className={styles.field}>
        <div ref={container} className={styles.canvas} role="img" aria-label={t('trails.play.arena')} />
        {notice && (
          <p className={styles.notice} role="status" style={{ '--orb': orbs[notice.orb].color } as React.CSSProperties}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d={orbs[notice.orb].icon} fillRule="evenodd" />
            </svg>
            {notice.text}
          </p>
        )}
      </div>

      <div className={`${styles.controls} ${you.length > 1 ? styles.shared : ''}`} data-sound="none">
        {isPractice && (
          <button
            type="button"
            className={`icon-button ${styles.pause}`}
            aria-label={t('trails.play.pauseButton')}
            onClick={togglePause}
          >
            <IoPause aria-hidden />
          </button>
        )}
        {/* As on the keyboard, the second rider is on the left */}
        {[...you].reverse().map((seat) => (
          <Fragment key={seat}>
            <div className={styles.energy} style={{ '--rider': colors[seat] } as React.CSSProperties}>
              <IoFlash aria-hidden />
              <span className={styles.meter} title={t('trails.play.energy')}>
                <span
                  ref={(element) => {
                    meters.current[seat] = element;
                  }}
                />
              </span>
            </div>
            <button
              type="button"
              className={`${styles.boost} ${seat === you[0] ? '' : styles.second}`}
              style={you.length > 1 ? ({ '--fill': colors[seat] } as React.CSSProperties) : undefined}
              onPointerDown={boost(seat, true)}
              onPointerUp={boost(seat, false)}
              onPointerCancel={boost(seat, false)}
              onPointerLeave={boost(seat, false)}
              onContextMenu={(event) => event.preventDefault()}
            >
              {t('trails.play.boost')}
            </button>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
