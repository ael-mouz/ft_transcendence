'use client';
import PlayerCard from '@/components/PlayerCard/PlayerCard';
import PracticeMatch from '@/components/PongGame/PracticeMatch';
import Link from 'next/link';
import styles from '@/app/(app)/game/game.module.css';
import { useState } from 'react';

const players: [{ name: string; imageUrl: string }, { name: string; imageUrl: string }] = [
  { name: 'player1', imageUrl: '/assets/images/players/player-1.jpg' },
  { name: 'player2', imageUrl: '/assets/images/players/player-7.jpg' },
];

const noStats = { win_games: 0, lose_games: 0, total_games: 0, scores: 0, total_minutes: 0 };

function Local() {
  const [winner, setWinner] = useState<(typeof players)[number] | null>(null);

  return (
    <div className={styles.arena}>
      <div className={styles.fill}>
        <PracticeMatch
          match={{ mode: 'local', ball_speed: 0, names: [players[0].name, players[1].name] }}
          players={players}
          onEnd={({ winnerSeat }) => setWinner(players[winnerSeat - 1])}
        />
      </div>
      {winner && (
        <div className={styles.overlay}>
          <p className={`${styles.overlayTitle} ${styles.victory}`}>Match won</p>
          <PlayerCard {...winner} stats={noStats} index={0} boxShadowsWinner />
          <Link href="/game" className="button">
            Play again
          </Link>
        </div>
      )}
    </div>
  );
}

export default Local;
