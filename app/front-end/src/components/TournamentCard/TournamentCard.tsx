import React from 'react';
import SafeImage from '../SafeImage/SafeImage';
import { IoTrashOutline } from 'react-icons/io5';
import styles from './TournamentCard.module.css';
import Link from 'next/link';
import { toast } from 'react-toastify';
import { LocalTournamentProps } from '@/lib/game/Tournament';
import { t } from '@/lib/text';

const defaultCover = '/assets/images/art/tournament.jpg';

interface TournamentCardProps {
  name: string;
  date: string;
  participantsJoined: number;
  imageUrl: string;
  pageUrl?: string;
  isFinished?: boolean;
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
  isFinished = false,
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
      toast.error(t('tournaments.cleared'));
      localStorage.removeItem('tournaments');
    }
  }

  // Tournaments created without a cover used to get a banner from Steam
  const cover = imageUrl?.includes('steamstatic.com') ? defaultCover : imageUrl;
  const label = { WATCH: t('tournaments.watch'), GO: t('tournaments.open') }[buttonText] ?? t('tournaments.join');
  const mainButton = (
    <button type="button" className="button small" onClick={() => setTournamentID(id)}>
      {label}
    </button>
  );

  return (
    <article className={`panel ${styles.card}`}>
      <div className={styles.image}>
        <SafeImage src={cover} fallback={defaultCover} />
      </div>
      <h2 className={`truncate ${styles.name}`} title={name}>
        {name}
      </h2>
      <p className={styles.meta}>
        <span>{date}</span>
        <span>{t('tournaments.players', { count: participantsJoined })}</span>
      </p>
      <div className={styles.seats} aria-hidden>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={i < participantsJoined ? styles.taken : ''} />
        ))}
      </div>
      <div className={styles.actions}>
        {isFinished ? (
          <Link href={`${pageUrl}/results`} className="button quiet small">
            {t('tournament.results')}
          </Link>
        ) : buttonText === 'WATCH' ? (
          mainButton
        ) : (
          <Link href={pageUrl}>{mainButton}</Link>
        )}
        {buttonText === 'GO' && (
          <button
            type="button"
            className="icon-button"
            aria-label={t('tournaments.deleteName', { name })}
            title={t('tournaments.delete')}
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
