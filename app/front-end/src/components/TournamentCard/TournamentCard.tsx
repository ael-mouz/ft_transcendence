import React from 'react';
import SafeImage from '../SafeImage/SafeImage';
import { IoTrashOutline } from 'react-icons/io5';
import styles from './TournamentCard.module.css';
import Link from 'next/link';
import { toast } from 'react-toastify';
import { LocalTournamentProps } from '@/lib/game/Tournament';

interface TournamentCardProps {
  name: string;
  date: string;
  participantsJoined: number;
  imageUrl: string;
  pageUrl?: string;
  isDisabled?: boolean;
  buttonText: string;
  id: string;
  setTournamentID?: React.Dispatch<React.SetStateAction<string>>;
  setRerenderLocalTourn?: React.Dispatch<React.SetStateAction<number>>;
}

const TournamentCard: React.FC<TournamentCardProps> = ({
  name,
  date,
  participantsJoined,
  imageUrl,
  pageUrl = '',
  buttonText = 'JOIN',
  id = '',
  setTournamentID = () => {},
  isDisabled = false,
  setRerenderLocalTourn = () => {},
}: TournamentCardProps) => {
  function deleteLocalTournament() {
    const item: string | null = localStorage.getItem('tournaments');
    if (!item) return;
    try {
      const tournaments: Array<LocalTournamentProps> = JSON.parse(item);
      const newTournaments = tournaments.filter((elem) => {
        if (elem.tournament_name !== name) return elem;
      });
      if (newTournaments.length === 0) {
        localStorage.removeItem('tournaments');
      } else {
        localStorage.setItem('tournaments', JSON.stringify(newTournaments));
      }
      setRerenderLocalTourn((prev: number) => (prev += 1));
    } catch (error) {
      toast.error('Error : cannot read tournaments data');
      localStorage.removeItem('tournaments');
    }
  }

  const label = { WATCH: 'Watch', GO: 'Open bracket' }[buttonText] ?? (isDisabled ? 'Finished' : 'Join');
  const mainButton = (
    <button type="button" className="button small" onClick={() => setTournamentID(id)} disabled={isDisabled}>
      {label}
    </button>
  );

  return (
    <article className={`panel ${styles.card}`}>
      <div className={styles.image}>
        <SafeImage src={imageUrl} alt="" />
      </div>
      <h2 className={`truncate ${styles.name}`} title={name}>
        {name}
      </h2>
      <p className={styles.meta}>
        <span>{date}</span>
        <span>{participantsJoined} of 8 players</span>
      </p>
      <div className={styles.seats} aria-hidden>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={i < participantsJoined ? styles.taken : ''} />
        ))}
      </div>
      <div className={styles.actions}>
        {buttonText === 'WATCH' || isDisabled ? mainButton : <Link href={pageUrl}>{mainButton}</Link>}
        {buttonText === 'GO' && (
          <button
            type="button"
            className="icon-button"
            aria-label={`Delete ${name}`}
            title="Delete tournament"
            onClick={() => deleteLocalTournament()}
          >
            <IoTrashOutline />
          </button>
        )}
      </div>
    </article>
  );
};

export default TournamentCard;
