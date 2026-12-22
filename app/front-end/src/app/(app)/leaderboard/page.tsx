import ServerData from '@/components/ServerData/ServerData';
import Leaderboard from './Leaderboard';

export default function LeaderboardPage() {
  return (
    <ServerData load={(get) => get('leaderboard')}>
      <Leaderboard />
    </ServerData>
  );
}
