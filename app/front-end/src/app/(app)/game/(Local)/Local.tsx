'use client';
import PlayerCard from '@/components/PlayerCard/PlayerCard';
import PongGameLocal from '@/components/PongGame/PongGameLocal';
import Link from 'next/link';
import styles from '@/app/(app)/game/game.module.css';
import { useEffect, useState } from 'react';

type SetScore = (
  side: 'side1' | 'side2',
  round: 'quarterfinals' | 'semifinals' | 'finals',
  matchIndex: number,
  userIndex: 0 | 1,
  newscore: number,
) => void;

type PromoteWinner = (
  side: 'side1' | 'side2',
  round: 'quarterfinals' | 'semifinals' | 'finals',
  matchIndex: number,
  userIndex: 0 | 1,
) => void;

type SetPageState = (pageState: string) => void;

type SetWinner_ = (winner: playerdata) => void;

interface LocalGame {
  user1name: string;
  user2name: string;
  user1image: string;
  user2image: string;
  side: 'side1' | 'side2';
  round: 'quarterfinals' | 'semifinals' | 'finals';
  matchIndex: number;
  user1Index: 0 | 1;
  user2Index: 0 | 1;
  setScore: SetScore | null;
  promoteWinner: PromoteWinner | null;
  setPageState_: SetPageState | null;
  setWinner: SetWinner_ | null;
  usesetter: 0 | 1;
}

interface Player {
  name: string;
  imageUrl: string;
  stats: {
    win_games: number;
    lose_games: number;
    total_games: number;
    scores: number;
    total_minutes: number;
  };
  index: number;
  boxShadowsWinner: boolean;
}

interface playerdata {
  name: string;
  imageUrl: string;
}

function Local() {
  const [pageState, setPageState] = useState<string>('Initial');
  const [effectRunCount, setEffectRunCount] = useState(0);
  const [winner, setWinner] = useState<Player>({
    name: '',
    imageUrl: '',
    stats: {
      win_games: 0,
      lose_games: 0,
      total_games: 0,
      scores: 0,
      total_minutes: 0,
    },
    index: 0,
    boxShadowsWinner: true,
  });

  const setWinner_ = (data: playerdata) => {
    setWinner((prev) => ({
      ...prev,
      name: data.name,
      imageUrl: data.imageUrl,
    }));
  };

  const [match, setMatch] = useState<LocalGame>({
    user1name: 'player1',
    user2name: 'player2',
    user1image: '/assets/images/players/player-1.jpg',
    user2image: '/assets/images/players/player-7.jpg',
    side: 'side1',
    round: 'quarterfinals',
    matchIndex: 0,
    user1Index: 0,
    user2Index: 1,
    setScore: null,
    promoteWinner: null,
    setPageState_: null,
    setWinner: setWinner_,
    usesetter: 0,
  });

  useEffect(() => {
    if (pageState === 'winner') return;
    if (winner.name !== '' && winner.imageUrl !== '') {
      setPageState('Winner');
    }
  }, [winner]);

  return (
    <div className={styles.arena}>
      <div className={styles.fill}>
        <PongGameLocal data={match} />
      </div>
      {pageState === 'Winner' && (
        <div className={styles.overlay}>
          <p className={`${styles.overlayTitle} ${styles.victory}`}>Match won</p>
          <PlayerCard {...winner} />
          <Link href="/game" className="button">
            Play again
          </Link>
        </div>
      )}
    </div>
  );
}

export default Local;
