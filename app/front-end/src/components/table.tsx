import React from 'react';
import styles from './styles/table.module.css';

interface GameData {
  image: string;
  player: string;
  score: number;
  date: string;
  result: 'WIN' | 'LOSS';
}
interface GameHistoryCardProps {
  data: GameData[];
}

const GameHistoryCard: React.FC<GameHistoryCardProps> = ({ data }: GameHistoryCardProps) => {
  if (data.length === 0) return <p className="empty">No matches yet. Play one and it shows up here.</p>;

  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Result</th>
            <th scope="col">Points</th>
            <th scope="col">Date</th>
          </tr>
        </thead>
        <tbody>
          {data.map((game, index) => (
            <tr key={index}>
              <td>
                <span className={`result ${game.result === 'WIN' ? 'win' : 'loss'}`}>
                  {game.result === 'WIN' ? 'Win' : 'Loss'}
                </span>
              </td>
              <td className={styles.points}>{game.score}</td>
              <td className={styles.date}>{game.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default GameHistoryCard;
