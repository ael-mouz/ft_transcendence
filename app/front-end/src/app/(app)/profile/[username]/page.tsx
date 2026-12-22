import ServerData from '@/components/ServerData/ServerData';
import { careerPath, tabOf } from '@/lib/career';
import { highlightsPath, profilePath } from '@/lib/stats';
import Player from './Player';

interface Props {
  params: { username: string };
  searchParams: { tab?: string };
}

export default function PlayerPage({ params, searchParams }: Props) {
  const username = decodeURIComponent(params.username);
  const tab = tabOf(searchParams.tab);
  return (
    <ServerData
      load={(get) =>
        Promise.all([
          get(profilePath(username)),
          get(careerPath(username)),
          tab === 'overview' && get(highlightsPath(username)),
          tab === 'matches' && get(careerPath(username, '/matches')),
        ])
      }
    >
      <Player username={username} />
    </ServerData>
  );
}
