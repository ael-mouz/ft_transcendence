import React from 'react';
import styles from './BoardItem.module.css';

interface boardItemProps {
  championName: string;
  score: number;
  imageSrc: string;
}

const BoardItem: React.FC<boardItemProps> = ({ championName, score, imageSrc }) => (
  <div className={styles.side}>
    <img src={imageSrc} alt="" />
    <p className={`truncate ${styles.name}`} title={championName}>
      {championName}
    </p>
    <p className={styles.score}>{score}</p>
  </div>
);

export default BoardItem;
