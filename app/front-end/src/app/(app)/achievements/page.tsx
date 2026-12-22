'use client';

import { useState } from 'react';
import ErrorScreen from '@/components/ErrorScreen/ErrorScreen';
import Loader from '@/components/Loader/Loader';
import Meter from '@/components/Meter/Meter';
import NavBar from '@/components/NavBar/NavBar';
import { errorFor } from '@/lib/errors';
import usePageData from '@/lib/pageData';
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
            <Meter value={value} max={target} label={title} />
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
  const { data, status, failed } = usePageData<{ achievements: Achievement[] }>('achievements');
  const achievements = data?.achievements.filter(({ name }) => name in achievementDetails);

  const shown = (achievements ?? []).filter(({ type }) => !types[tab] || type === types[tab]);
  const unlocked = shown.filter((achievement) => achievement.unlocked).length;

  if (failed) return <ErrorScreen code={errorFor(status)} />;

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Achievements</h1>
        <NavBar options={Object.keys(types)} setChoosenTab={setTab} />
      </div>
      {!failed && !achievements && <Loader label="Loading your achievements" />}
      {achievements && (
        <>
          <div className={styles.progress}>
            <Meter value={unlocked} max={shown.length} label="Achievements unlocked" />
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
