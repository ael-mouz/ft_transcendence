'use client';

import Cookies from 'js-cookie';
import { useLayoutEffect, useState, useEffect } from 'react';

import {
  FuturePredictionsTypes,
  StatisticsDataTypes,
  AchivementTypes,
  PlayerMatchesTypes,
  PlayerStatsTypes,
} from '@/lib/StatisticsPageTypes/StatisticsPageTypes';
import styles from './styles.module.css';
import { FuturePredictionGraph } from '@/components/statistics/graph';
import { GameHistoryTable, GameHistoryTableTypes } from '@/components/statistics/historyTable';
import { StatisticCard } from '@/components/statistics/playerCard';
import { PlayerStats } from '@/components/statistics/playerStats';
import Loader from '@/components/Loader/Loader';

const achivImage: { [key: string]: string } = {
  early: '/assets/images/badges/early.webp',
  unstoppable: '/assets/images/badges/unstoppable.webp',
  front: '/assets/images/badges/front.webp',
  speedy: '/assets/images/badges/speedy.webp',
  win20: '/assets/images/badges/win20.webp',
  king: '/assets/images/badges/king.webp',
};

const achivName: { [key: string]: string } = {
  early: 'Early bird',
  unstoppable: 'Unstoppable force',
  front: 'Frontrunner',
  speedy: 'Speedy victory',
  win20: 'Twenty wins',
  king: 'Table king / queen',
};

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
  const [image_url, setImageURL] = useState<string>('');
  const [playerMatches, setPlayerMatches] = useState<PlayerMatchesTypes[]>([]);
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
      setImageURL(data.image_url ?? '');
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
              body={(lastAchiv?.achievement_name && achivName[lastAchiv.achievement_name]) || ''}
              imgSrc={(lastAchiv?.achievement_name && achivImage[lastAchiv.achievement_name]) || ''}
            />
          </div>
        </div>
        <GameHistoryTable playerMatches={playerMatches} image_url={image_url} />
      </div>
    </div>
  );
}

export default StatisticsPage;
