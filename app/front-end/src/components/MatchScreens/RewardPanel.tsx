import { useEffect, useState } from 'react';
import { FaArrowDown, FaArrowUp } from 'react-icons/fa';
import Meter from '@/components/Meter/Meter';
import type { Reward } from '@/lib/game/messages';
import { playSound } from '@/lib/sound';
import { t } from '@/lib/text';
import styles from './RewardPanel.module.css';

const START_MS = 500;
const FILL_MS = 650;

/** The progress to the next level is the fraction of the level. */
const progress = (level: number) => (level % 1) * 100;

/** How far a ranked match moved the player. The level fills up from where it was. */
export default function RewardPanel({ reward }: { reward: Reward | null }) {
  const [level, setLevel] = useState(1);
  const [filled, setFilled] = useState(0);

  useEffect(() => {
    if (!reward) return;
    const { level_before: before, level_after: after } = reward;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (ms: number, step: () => void) => timers.push(setTimeout(step, ms));
    setLevel(Math.floor(before));
    setFilled(progress(before));
    if (Math.floor(after) === Math.floor(before)) later(START_MS, () => setFilled(progress(after)));
    else {
      later(START_MS, () => setFilled(100));
      later(START_MS + FILL_MS, () => {
        // A new meter starts empty instead of running backwards
        setLevel(Math.floor(after));
        setFilled(0);
        playSound('success');
      });
      later(START_MS + FILL_MS + 60, () => setFilled(progress(after)));
    }
    return () => timers.forEach(clearTimeout);
  }, [reward]);

  if (!reward)
    return (
      <div className={styles.reward} role="status">
        <p className={styles.waiting}>{t('match.result.counting')}</p>
      </div>
    );

  const isNewLevel = level > Math.floor(reward.level_before);
  // Rank 1 is the top
  const climbed = reward.rank_before - reward.rank_after;
  const movement = !reward.rank_before
    ? t('match.result.rankNew')
    : climbed > 0
      ? t('match.result.rankUp', { count: climbed })
      : climbed < 0
        ? t('match.result.rankDown', { count: -climbed })
        : t('match.result.rankSame');

  return (
    <div className={styles.reward}>
      <div className={styles.level}>
        <p>
          <strong className="honor">{t('match.result.level', { level })}</strong>
          {isNewLevel && <span className={styles.up}>{t('match.result.levelUp')}</span>}
          <span className={styles.experience}>{t('match.result.experience', { count: reward.experience })}</span>
        </p>
        <Meter key={level} value={filled} max={100} label={t('match.result.level', { level })} />
      </div>
      {/* Only matches between two players are ranked, so somebody may not have a rank yet */}
      {reward.rank_after > 0 && (
        <p className={styles.rank}>
          <strong className="honor">{t('match.result.rank', { rank: reward.rank_after })}</strong>
          <span className={climbed > 0 || !reward.rank_before ? styles.up : climbed < 0 ? styles.down : ''}>
            {reward.rank_before > 0 && climbed > 0 && <FaArrowUp aria-hidden />}
            {reward.rank_before > 0 && climbed < 0 && <FaArrowDown aria-hidden />}
            {movement}
          </span>
        </p>
      )}
    </div>
  );
}
