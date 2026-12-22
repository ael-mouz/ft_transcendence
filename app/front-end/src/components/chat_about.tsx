'use client';
import React from 'react';
import styles from './styles/chat_about.module.css';
import Link from 'next/link';
import { IoClose } from 'react-icons/io5';
import { useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import { toast } from 'react-toastify';

interface Props {
  handleClose: () => void;
  selectedChat: string;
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

export default function ChatAbout({ handleClose, selectedChat }: Props) {
  const [profile, setProfile] = useState<ProfileData | undefined>({
    id: 0,
    username: '.....',
    email: '...',
    first_name: '...',
    last_name: '...',
    intro: '...',
    quote: '...',
    rank: '0',
    level: 0,
    score: 0,
    cover_url: '',
    location: '...',
    total_games: 0,
    win_games: 0,
    lose_games: 0,
    all_time_minutes: 0,
    image_url: '/assets/images/gameProfiles/default_profile.png',
    summary: { months: [], win: [], lose: [] },
  });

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
    } else if (selectedChat !== 'none') toast.error('Access token is undefined or false');
  };

  useEffect(() => {
    fetchProfileData();
  }, []);

  useEffect(() => {
    fetchProfileData();
  }, [selectedChat]);

  if (selectedChat === 'none' || !profile) return null;

  return (
    <div className={styles.about}>
      <button type="button" className={`icon-button ${styles.close}`} aria-label="Close" onClick={handleClose}>
        <IoClose />
      </button>
      <img
        className={styles.portrait}
        width={132}
        height={148}
        src={profile.image_url || '/assets/images/gameProfiles/default_profile.png'}
        alt=""
      />
      <h2 className={styles.name}>
        {profile.first_name} {profile.last_name}
      </h2>
      {profile.location && <p className={styles.location}>{profile.location}</p>}
      {profile.quote && <p className={styles.quote}>{profile.quote}</p>}
      <dl className={styles.figures}>
        {[
          ['Rank', profile.rank],
          ['Score', profile.score],
          ['Wins', profile.win_games],
          ['Losses', profile.lose_games],
          ['Matches', profile.total_games],
          ['Minutes played', profile.all_time_minutes],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value ?? '–'}</dd>
          </div>
        ))}
      </dl>
      <Link className="button quiet" href={`/profile/${selectedChat}`}>
        View profile
      </Link>
    </div>
  );
}
