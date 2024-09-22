'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import PongGameLocal from '@/components/PongGame/PongGameLocal';
import TouchControls from '@/components/TouchControls/TouchControls';
import gameStyles from '@/app/(app)/game/game.module.css';
import api from '@/lib/api';
import { ComputerLevel } from '@/lib/game/computer';
import { tableViews } from '@/lib/game/tableView';
import styles from './Computer.module.css';

const levels: { level: ComputerLevel; title: string; text: string }[] = [
  {
    level: 'easy',
    title: 'Rookie',
    text: 'A slow ball and an opponent who often misses. Good for learning the table.',
  },
  { level: 'medium', title: 'Contender', text: 'A regular match. It reads the ball, but it can be caught out.' },
  { level: 'hard', title: 'Overdrive', text: 'A fast ball and an opponent who rarely gives a point away.' },
];

const computer = { name: 'Computer', image: '/assets/images/players/player-4.jpg' };

export default function Computer() {
  const router = useRouter();
  const [me, setMe] = useState({ name: 'You', image: '/assets/images/gameProfiles/default_profile.png' });
  const [level, setLevel] = useState<ComputerLevel | null>(null);
  const [won, setWon] = useState<boolean | null>(null);
  const [view, setView] = useState<string>(() => Cookies.get('local_table_view') ?? tableViews.horizontal);
  // A new number starts the match over
  const [round, setRound] = useState(0);

  useEffect(() => {
    api<{ username: string; image_url: string | null }>('profile').then(({ ok, data }) => {
      if (ok && data) setMe((old) => ({ name: data.username, image: data.image_url || old.image }));
    });
  }, []);

  const start = (next: ComputerLevel | null) => {
    setWon(null);
    setLevel(next);
    setRound((old) => old + 1);
  };

  if (!level)
    return (
      <div className="page">
        <div className="page-head">
          <h1 className="page-title">Play the computer</h1>
          <button type="button" className="button quiet" onClick={() => router.push('/game')}>
            Back
          </button>
        </div>
        <div className={styles.layout}>
          <img className={styles.portrait} src={computer.image} alt="" />
          <div className={styles.levels}>
            {levels.map(({ level: value, title, text }) => (
              <button key={value} type="button" className={`panel ${styles.level}`} onClick={() => start(value)}>
                <strong>{title}</strong>
                <span>{text}</span>
              </button>
            ))}
            <p className={styles.note}>
              Move with <kbd>↑</kbd> <kbd>↓</kbd> or <kbd>W</kbd> <kbd>S</kbd>, and pause with <kbd>Space</kbd>. These
              matches are practice, so they don’t change your level or rank.
            </p>
          </div>
        </div>
      </div>
    );

  return (
    <div className={gameStyles.arena}>
      <div className={gameStyles.fill}>
        <PongGameLocal
          key={round}
          data={{
            user1name: me.name,
            user1image: me.image,
            user2name: computer.name,
            user2image: computer.image,
            computer: level,
            onView: setView,
            side: 'side1',
            round: 'quarterfinals',
            matchIndex: 0,
            user1Index: 0,
            user2Index: 1,
            setScore: null,
            promoteWinner: null,
            setPageState_: null,
            setWinner: (winner) => setWon(winner.name !== computer.name || winner.imageUrl !== computer.image),
            usesetter: 0,
          }}
        />
        {won === null && (
          <TouchControls keys={view === tableViews.horizontal ? 'ArrowUp ArrowDown' : 'ArrowLeft ArrowRight'} />
        )}
      </div>
      {won !== null && (
        <div className={gameStyles.overlay} role="status">
          <p className={`${gameStyles.overlayTitle} ${won ? gameStyles.victory : gameStyles.defeat}`}>
            {won ? 'Victory' : 'Defeat'}
          </p>
          <div className={gameStyles.actions}>
            <button type="button" className="button" onClick={() => start(level)}>
              Play again
            </button>
            <button type="button" className="button quiet" onClick={() => start(null)}>
              Change level
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
