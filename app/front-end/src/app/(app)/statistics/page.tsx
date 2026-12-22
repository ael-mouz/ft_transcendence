'use client';

import { PlayerStatsTypes, PredictionsData, StatisticsDataTypes } from '@/lib/StatisticsPageTypes/StatisticsPageTypes';
import styles from './styles.module.css';
import { FuturePredictionGraph } from '@/components/statistics/graph';
import { GameHistoryTable } from '@/components/statistics/historyTable';
import { achievementDetails } from '@/lib/achievements';
import { StatisticCard } from '@/components/statistics/playerCard';
import { PlayerStats } from '@/components/statistics/playerStats';
import usePageData from '@/lib/pageData';
import Loader from '@/components/Loader/Loader';

function getPlayerStatsFromData(data: Partial<StatisticsDataTypes>): PlayerStatsTypes {
  const stats: PlayerStatsTypes = {
    scores: 0,
    tackles: 0,
    win_rate: 0,
    wins: 0,
    loses: 0,
  };

  stats.scores = data.scores ?? 0;
  stats.loses = data.loses ?? 0;
  stats.tackles = data.tackles ?? 0;
  stats.wins = data.wins ?? 0;
  stats.win_rate = data.win_rate ?? 0;
  return stats;
}

function StatisticsPage() {
  const { data, failed } = usePageData<StatisticsDataTypes>('statistics');
  // Working out the prediction takes the back end much longer than all the rest
  const predictions = usePageData<PredictionsData>('statistics/predictions');

  if (failed)
    return (
      <div className="page">
        <p className="empty">Your statistics could not be loaded. Reload the page to try again.</p>
      </div>
    );
  if (!data) return <Loader size="page" label="Loading your statistics" />;

  const lastAchievement = achievementDetails[data.last_achiev?.achievement_name ?? ''];

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Statistics</h1>
      </div>
      <div className={styles.layout}>
        <div className={styles.column}>
          <PlayerStats stats={getPlayerStatsFromData(data)} />
          <FuturePredictionGraph
            isLoading={!predictions.data && !predictions.failed}
            futurePredictions={predictions.data?.future_predictions ?? []}
          />
          <div className={styles.cards}>
            <StatisticCard title="Top player" body={data.top_player ?? ''} imgSrc="/assets/images/badges/player.webp" />
            <StatisticCard
              title="Average score"
              body={+(data.avg_score ?? 0).toFixed(2)}
              imgSrc="/assets/images/badges/paddle.webp"
            />
            <StatisticCard
              title="Latest achievement"
              body={lastAchievement?.title ?? ''}
              imgSrc={lastAchievement?.image ?? ''}
            />
          </div>
        </div>
        <GameHistoryTable playerMatches={data.player_matches ?? []} />
      </div>
    </div>
  );
}

export default StatisticsPage;
