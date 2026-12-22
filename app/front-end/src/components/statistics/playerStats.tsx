import styles from '@/app/(app)/statistics/styles.module.css';
import { PlayerStatsTypes } from '@/lib/StatisticsPageTypes/StatisticsPageTypes';

function PlayerStats({ stats }: { stats: PlayerStatsTypes }) {
  const { wins = 0, loses = 0, tackles = 0, scores = 0, win_rate = 0 } = stats;
  const total = wins + loses;

  return (
    <section className={`panel gilded ${styles.summary}`}>
      <div className={styles.rate}>
        <h2>Win rate</h2>
        <p>{win_rate.toFixed(1)}%</p>
      </div>
      <div className={styles.breakdown}>
        <div className={styles.split} aria-hidden>
          {total > 0 && (
            <>
              <span className={styles.winBar} style={{ flexGrow: wins }} />
              <span className={styles.lossBar} style={{ flexGrow: loses }} />
            </>
          )}
        </div>
        <dl className={styles.figures}>
          <div className={styles.winKey}>
            <dt>Wins</dt>
            <dd>{wins}</dd>
          </div>
          <div className={styles.lossKey}>
            <dt>Losses</dt>
            <dd>{loses}</dd>
          </div>
          <div>
            <dt>Points scored</dt>
            <dd>{scores}</dd>
          </div>
          <div>
            <dt>Ball hits</dt>
            <dd>{tackles}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export { PlayerStats };
