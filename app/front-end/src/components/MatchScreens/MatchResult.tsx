import { useEffect, useRef, useState } from 'react';
import Avatar from '@/components/Avatar/Avatar';
import { characterOf } from '@/lib/game/characters';
import type { MatchResult as Result, Reward } from '@/lib/game/messages';
import { playSound } from '@/lib/sound';
import { formatDuration, formatHits, formatSpeed } from '@/lib/stats';
import { t } from '@/lib/text';
import type { Fighter } from './VersusIntro';
import RewardPanel from './RewardPanel';
import styles from './MatchResult.module.css';

interface Props {
  won: boolean;
  /** Instead of "Victory" or "Defeat", when two people played at one keyboard. */
  title?: string;
  /** This player, or the winner of a match at one keyboard, then the other one. */
  fighters: [Fighter, Fighter];
  score: [number, number];
  summary: Result['summary'];
  /** Undefined for practice, and null until the server has counted a ranked match. */
  reward?: Reward | null;
  note?: string;
  /** The buttons. */
  children?: React.ReactNode;
}

const BANNER_MS = 1700;

/** The end of a match: one word across the screen, then what the match was worth and where to go next. */
export default function MatchResult({ won, title, fighters, score, summary, reward, note, children }: Props) {
  const [isBanner, setIsBanner] = useState(true);
  const [me, rival] = fighters;
  const character = characterOf(me.character);
  const word = title ?? t(won ? 'match.result.victory' : 'match.result.defeat');

  useEffect(() => {
    playSound(won ? 'victory' : 'defeat');
    const timer = setTimeout(() => setIsBanner(false), BANNER_MS);
    return () => clearTimeout(timer);
  }, []);
  // The table is gone, and with it the place of the keyboard
  const details = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!isBanner) details.current?.focus({ preventScroll: true });
  }, [isBanner]);

  const look = `${won ? styles.won : styles.lost} ${character ? '' : styles.plain}`;
  const color = character && ({ '--color': character.color } as React.CSSProperties);

  if (isBanner)
    return (
      <div className={`${styles.banner} ${look}`} style={color} role="status" onClick={() => setIsBanner(false)}>
        <div className={styles.band}>
          <p className={title ? styles.long : undefined}>{word}</p>
        </div>
      </div>
    );

  return (
    <section
      ref={details}
      tabIndex={-1}
      className={`${styles.details} ${look}`}
      style={color}
      aria-label={`${word}, ${score[0]}–${score[1]}`}
    >
      <div className={styles.stage}>
        {character ? <img src={character.image} alt="" /> : <Avatar className="" src={me.imageUrl} />}
      </div>
      <div className={styles.panel}>
        <h2 className={`${styles.word} ${title ? styles.long : ''}`}>{word}</h2>
        <p className={styles.score}>
          <span className="truncate">{me.name}</span>
          <b>
            {score[0]}–{score[1]}
          </b>
          <span className="truncate">{rival.name}</span>
        </p>
        <dl className={styles.figures}>
          {[
            [t('match.result.rally'), formatHits(summary.longest_rally)],
            [t('match.result.speed'), formatSpeed(summary.top_ball_speed)],
            [t('match.result.time'), formatDuration(summary.seconds)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {reward !== undefined && <RewardPanel reward={reward} />}
        {note && <p className={styles.note}>{note}</p>}
        <div className={styles.actions}>{children}</div>
      </div>
    </section>
  );
}
