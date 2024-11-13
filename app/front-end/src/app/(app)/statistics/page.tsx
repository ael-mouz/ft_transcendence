import ServerData from '@/components/ServerData/ServerData';
import { statisticsPath } from '@/lib/stats';
import Statistics from './Statistics';

/** Your statistics, or those of the player in "?player=". */
export default function StatisticsPage({ searchParams: { player } }: { searchParams: { player?: string } }) {
  return (
    <ServerData load={(get, timeZone) => get(statisticsPath(timeZone, player))}>
      <Statistics />
    </ServerData>
  );
}
