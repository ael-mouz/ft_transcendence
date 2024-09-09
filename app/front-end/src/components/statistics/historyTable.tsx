import GameHistoryCard from '@/components/table';
import { PlayerMatchesTypes } from '@/lib/StatisticsPageTypes/StatisticsPageTypes';

interface GameData {
  image: string;
  player: string;
  score: number;
  date: string;
  result: 'WIN' | 'LOSS';
}

interface GameHistoryTableTypes {
  playerMatches: PlayerMatchesTypes[];
  image_url: string;
}

function prepareDataForTable({ playerMatches, image_url }: GameHistoryTableTypes): GameData[] {
  const rows: GameData[] = [];
  let data: GameData = {
    image: '',
    player: '',
    score: 0,
    date: '',
    result: 'WIN',
  };

  playerMatches.forEach((value) => {
    const data = {
      image: image_url,
      player: value.player_name,
      date: value.date,
      score: value.player_score,
      result: value.result,
    };

    rows.push(data);
  });
  return rows;
}

// take a prop, and adapt keys
function GameHistoryTable({ playerMatches, image_url }: GameHistoryTableTypes) {
  const rows = prepareDataForTable({ playerMatches, image_url });

  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">Match history</h2>
      </div>
      <GameHistoryCard data={rows} />
    </section>
  );
}

export type { GameHistoryTableTypes as GameHistoryTableTypes };
export { GameHistoryTable };
