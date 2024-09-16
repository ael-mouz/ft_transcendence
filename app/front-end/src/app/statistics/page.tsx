'use client';

import Cookies from 'js-cookie';
import { useLayoutEffect, useState, useEffect } from 'react';

import {
  FuturePredictionsTypes,
  StatisticsDataTypes,
  AchivementTypes,
  PlayerStatsTypes,
} from '@/lib/StatisticsPageTypes/StatisticsPageTypes';
import styles from './styles.module.css';
import { FuturePredictionGraph } from '@/components/statistics/graph';
import { GameHistoryTable } from '@/components/statistics/historyTable';
import { MatchRow } from '@/components/table';
import { achievementDetails } from '@/lib/achievements';
import { StatisticCard } from '@/components/statistics/playerCard';
import { PlayerStats } from '@/components/statistics/playerStats';
import Loader from '@/components/Loader/Loader';

async function getData(): Promise<StatisticsDataTypes> {
  let data: Partial<Promise<StatisticsDataTypes>> = {};
  const access = Cookies.get('access');
  if (access) {
    try {
      const csrftoken = Cookies.get('csrftoken') || '';
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/statistics`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
      });

      data = await response.json();
    } catch (error: any) {
      // console.error(`Error : ${error.message}`);
    }
  }

  return data as StatisticsDataTypes;
}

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
  const [futurePredictions, setFuturePredictions] = useState<FuturePredictionsTypes[] | string[]>([]);
  const [topPlayer, setTopPlayer] = useState<string>('');
  const [playerMatches, setPlayerMatches] = useState<MatchRow[]>([]);
  const [avgScore, setAvgScore] = useState<number>(0);
  const [lastAchiv, setLastAchiv] = useState<Partial<AchivementTypes>>({});
  const [playerStats, setPlayerStats] = useState<Partial<PlayerStatsTypes>>({});

  const [isLoading, setIsLoading] = useState<boolean>(true);

  let data: Partial<StatisticsDataTypes> = {};

  useEffect(() => {
    (async () => {
      data = await getData();
      setTopPlayer(data.top_player ?? '');
      setFuturePredictions(data.future_predictions ?? []);
      setAvgScore(data.avg_score ? +data.avg_score.toFixed(2) : 0);
      setLastAchiv((data.last_achiev as AchivementTypes) ?? (data.last_achiev as undefined));
      setPlayerMatches(data.player_matches ?? []);
      setPlayerStats(getPlayerStatsFromData(data));
      setIsLoading(false);
    })();
  }, []);

  if (isLoading) return <Loader size="page" label="Loading your statistics" />;

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Statistics</h1>
      </div>
      <div className={styles.layout}>
        <div className={styles.column}>
          <PlayerStats stats={playerStats as PlayerStatsTypes} />
          <FuturePredictionGraph futurePredictions={futurePredictions} />
          <div className={styles.cards}>
            <StatisticCard title="Top player" body={topPlayer} imgSrc="/assets/images/badges/player.webp" />
            <StatisticCard title="Average score" body={avgScore} imgSrc="/assets/images/badges/paddle.webp" />
            <StatisticCard
              title="Latest achievement"
              body={achievementDetails[lastAchiv?.achievement_name ?? '']?.title ?? ''}
              imgSrc={achievementDetails[lastAchiv?.achievement_name ?? '']?.image ?? ''}
            />
          </div>
        </div>
        <GameHistoryTable playerMatches={playerMatches} />
      </div>
    </div>
  );
}

export default StatisticsPage;
