'use client';
import React from 'react';
import styles from './styles/chat_about.module.css';
import Link from 'next/link';
import { IoClose } from 'react-icons/io5';
import { useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import { sessionExpired } from '@/utils/notify';
import Avatar from '@/components/Avatar/Avatar';
import Loader from '@/components/Loader/Loader';
import { placeName } from '@/lib/names';
import { t } from '@/lib/text';

interface Props {
  handleClose: () => void;
  selectedChat: string;
  /** Stay empty while loading, when the chat beside it already shows a loader. */
  quiet?: boolean;
}

interface MonthlyStats {
  months: string[];
  win: number[];
  lose: number[];
}

interface ProfileData {
  id: number;
  username: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  intro: string | null;
  quote: string | null;
  rank: string | null;
  level: number | null;
  score: number | null;
  cover_url: string | null;
  location: string | null;
  total_games: number;
  win_games: number;
  lose_games: number;
  all_time_minutes: number;
  image_url: string | null;
  summary: MonthlyStats;
}

export default function ChatAbout({ handleClose, selectedChat, quiet = false }: Props) {
  const [profile, setProfile] = useState<ProfileData | undefined>(undefined);

  const fetchProfileData = async () => {
    const access = Cookies.get('access');
    if (access && selectedChat !== 'none') {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/profile/${selectedChat}`, {
          headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
        });

        if (!res.ok) throw new Error('Failed to fetch data');

        const data = await res.json();
        setProfile(data);
      } catch (error) {
        // console.error(`Error : ${error}`);
      }
    } else if (selectedChat !== 'none') sessionExpired();
  };

  useEffect(() => {
    setProfile(undefined);
    fetchProfileData();
  }, [selectedChat]);

  if (selectedChat === 'none') return null;
  if (!profile) return quiet ? null : <Loader label={t('chat.loadingPlayer')} />;

  return (
    <div className={styles.about}>
      <button
        type="button"
        className={`icon-button ${styles.close}`}
        aria-label={t('common.close')}
        onClick={handleClose}
      >
        <IoClose />
      </button>
      <Avatar className={styles.portrait} width={132} height={148} src={profile.image_url} alt="" />
      <h2 className={styles.name}>
        {profile.first_name} {profile.last_name}
      </h2>
      {profile.location && <p className={styles.location}>{placeName(profile.location)}</p>}
      {profile.quote && (
        <p className={styles.quote} dir="auto">
          {profile.quote}
        </p>
      )}
      <dl className={styles.figures}>
        {[
          [t('chat.rank'), profile.rank],
          [t('chat.score'), profile.score],
          [t('chat.wins'), profile.win_games],
          [t('chat.losses'), profile.lose_games],
          [t('chat.matches'), profile.total_games],
          [t('chat.minutes'), profile.all_time_minutes],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value ?? '–'}</dd>
          </div>
        ))}
      </dl>
      <Link className="button quiet" href={`/profile/${selectedChat}`}>
        {t('chat.viewProfile')}
      </Link>
    </div>
  );
}
