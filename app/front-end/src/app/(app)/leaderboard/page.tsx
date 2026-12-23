import ServerData from '@/components/ServerData/ServerData';
import Leaderboard from './Leaderboard';
import { titled } from '@/lib/pageTitle';

export const generateMetadata = titled('access.title.leaderboard');

export default function LeaderboardPage() {
  return (
    <ServerData load={(get) => get('leaderboard')}>
      <Leaderboard />
    </ServerData>
  );
}
