import ServerData from '@/components/ServerData/ServerData';
import { statisticsPath } from '@/lib/stats';
import Statistics from './Statistics';
import { titled } from '@/lib/pageTitle';

export const generateMetadata = titled('access.title.statistics');

/** Your statistics, or those of the player in "?player=". */
export default async function StatisticsPage({ searchParams }: { searchParams: Promise<{ player?: string }> }) {
  const { player } = await searchParams;
  return (
    <ServerData load={(get, timeZone) => get(statisticsPath(timeZone, player))}>
      <Statistics />
    </ServerData>
  );
}
