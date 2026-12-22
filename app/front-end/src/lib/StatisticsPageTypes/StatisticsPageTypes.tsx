import { MatchRow } from '@/components/table';
interface PlayerStatsTypes {
  scores: number;
  tackles: number;
  win_rate: number;
  wins: number;
  loses: number;
}

interface FuturePredictionsTypes {
  date: string;
  predicted_score: number;
}

interface AchivementTypes {
  achievement_id: number;
  achievement_name: string;
  achievement_type: string;
}

interface StatisticsDataTypes {
  id: number;
  username: string;
  image_url: string;
  top_player: string;
  avg_score: number | null;
  last_achiev: AchivementTypes | null;
  loses: number;
  wins: number;
  scores: number;
  tackles: number;
  win_rate: number;
  player_matches: MatchRow[];
}

/** The back end sends an error in place of the list when there are too few matches. */
interface PredictionsData {
  future_predictions: FuturePredictionsTypes[] | { error: string } | null;
}

export type {
  PredictionsData,
  StatisticsDataTypes as StatisticsDataTypes,
  FuturePredictionsTypes as FuturePredictionsTypes,
  AchivementTypes as AchivementTypes,
  PlayerStatsTypes as PlayerStatsTypes,
};
