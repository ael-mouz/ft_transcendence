import React from 'react';

import styles from './PlayerCard.module.css';
import Avatar from '@/components/Avatar/Avatar';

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

const PlayerCard: React.FC<Player> = ({ name, imageUrl, stats, index, boxShadowsWinner }: Player) => {
  const figures = [
    ['Wins', stats.win_games],
    ['Losses', stats.lose_games],
    ['Matches', stats.total_games],
    ['Points', stats.scores],
    ['Minutes', Math.round(stats.total_minutes)],
  ];
  const side = index === 1 ? styles.left : index === 2 ? styles.right : '';

  return (
    <article className={`${styles.card} ${side} ${boxShadowsWinner ? styles.winner : ''}`}>
      <div className={styles.inner}>
        <Avatar className="" src={imageUrl} />
        <div className={styles.info}>
          <h2 title={name}>{name || 'Player'}</h2>
          {/* Local players have no saved record */}
          {stats.total_games > 0 && (
            <dl>
              {figures.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </article>
  );
};

export default PlayerCard;
