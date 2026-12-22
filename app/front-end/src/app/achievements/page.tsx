'use client';

import { useEffect, useState } from 'react';
import Loader from '@/components/Loader/Loader';
import NavBar from '@/components/NavBar/NavBar';
import api from '@/lib/api';
import { achievementDetails, AchievementType } from '@/lib/achievements';
import styles from './styles.module.css';

interface Achievement {
  name: string;
  type: AchievementType;
  unlocked: boolean;
  date: string | null;
  /** Progress towards the target. Both are null for one-time feats. */
  value: number | null;
  target: number | null;
}

const types: Record<string, AchievementType | undefined> = {
  All: undefined,
  Match: 'match',
  Tournament: 'tournament',
  Career: 'career',
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div
      className={styles.track}
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <span style={{ width: `${(value / max) * 100}%` }} />
    </div>
  );
}

function AchievementCard({ name, unlocked, date, value, target }: Achievement) {
  const { title, description, image } = achievementDetails[name];

  return (
    <article className={`panel ${unlocked ? 'gilded' : styles.locked} ${styles.card}`}>
      <img src={image} alt="" />
      <div className={styles.text}>
        <h2 className="panel-title">{title}</h2>
        <p>{description}</p>
        {!unlocked && target !== null && value !== null ? (
          <div className={styles.goal}>
            <Progress value={value} max={target} label={title} />
            <span>
              {value} of {target}
            </span>
          </div>
        ) : (
          <span className={styles.state}>{unlocked && date ? `Unlocked ${formatDate(date)}` : 'Locked'}</span>
        )}
      </div>
    </article>
  );
}

export default function AchievementsPage() {
  const [tab, setTab] = useState<string>('All');
  const [achievements, setAchievements] = useState<Achievement[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api<{ achievements: Achievement[] }>('achievements').then(({ ok, data }) => {
      if (ok && data) setAchievements(data.achievements.filter(({ name }) => name in achievementDetails));
      else setFailed(true);
    });
  }, []);

  const shown = (achievements ?? []).filter(({ type }) => !types[tab] || type === types[tab]);
  const unlocked = shown.filter((achievement) => achievement.unlocked).length;

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Achievements</h1>
        <NavBar options={Object.keys(types)} setChoosenTab={setTab} />
      </div>
      {failed && <p className="empty">Your achievements could not be loaded. Reload the page to try again.</p>}
      {!failed && !achievements && <Loader label="Loading your achievements" />}
      {achievements && (
        <>
          <div className={styles.progress}>
            <Progress value={unlocked} max={shown.length} label="Achievements unlocked" />
            <strong>
              {unlocked} of {shown.length} unlocked
            </strong>
          </div>
          <div className={styles.grid}>
            {shown.map((achievement) => (
              <AchievementCard key={achievement.name} {...achievement} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
