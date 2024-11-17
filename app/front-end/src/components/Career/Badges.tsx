import { useState } from 'react';
import Meter from '@/components/Meter/Meter';
import NavBar from '@/components/NavBar/NavBar';
import { type AchievementName, achievementText, badgeImages, isAchievement } from '@/lib/achievements';
import type { Badge } from '@/lib/career';
import { formatDay, formatNumber } from '@/lib/stats';
import { useTimeZone } from '@/lib/timeZone';
import { t } from '@/lib/text';
import styles from './Badges.module.css';

const kinds = ['all', 'match', 'tournament', 'career'] as const;

const isKnown = (badge: Badge): badge is Badge & { name: AchievementName } => isAchievement(badge.name);

function BadgeCard({ name, unlocked, date, value, target, share }: Badge & { name: AchievementName }) {
  const timeZone = useTimeZone();
  const { title, description } = achievementText(name);

  return (
    <article className={`panel ${unlocked ? 'gilded' : styles.locked} ${styles.card}`}>
      <img src={badgeImages[name]} alt="" />
      <div className={styles.text}>
        <h2 className="panel-title">{title}</h2>
        <p>{description}</p>
        {!unlocked && target !== null && value !== null ? (
          <div className={styles.goal}>
            <Meter value={value} max={target} label={title} />
            <span>{t('career.badge.progress', { value: formatNumber(value), target: formatNumber(target) })}</span>
          </div>
        ) : (
          <span className={styles.state}>
            {unlocked && date
              ? t('career.badge.unlocked', { date: formatDay(date, timeZone) })
              : t('career.badge.locked')}
          </span>
        )}
        <span className={styles.share}>
          {share > 0 ? t('career.badge.share', { share: formatNumber(share) }) : t('career.badge.shareNone')}
        </span>
      </div>
    </article>
  );
}

/** Every badge, also those the player doesn't have yet, and how rare they are. */
export default function Badges({ badges }: { badges: Badge[] }) {
  const [kind, setKind] = useState<(typeof kinds)[number]>('all');
  const shown = badges
    .filter(isKnown)
    .filter(({ type }) => kind === 'all' || kind === type)
    .sort((one, other) => Number(other.unlocked) - Number(one.unlocked));
  const unlocked = shown.filter((badge) => badge.unlocked).length;

  return (
    <>
      <div className={styles.head}>
        <NavBar tabs={kinds} label={(name) => t(`career.badge.${name}`)} onChange={setKind} />
        <div className={styles.progress}>
          <Meter value={unlocked} max={shown.length} label={t('career.tab.badges')} />
          <strong>{t('career.badge.count', { count: unlocked, total: shown.length })}</strong>
        </div>
      </div>
      <div className={styles.grid}>
        {shown.map((badge) => (
          <BadgeCard key={badge.name} {...badge} />
        ))}
      </div>
    </>
  );
}
