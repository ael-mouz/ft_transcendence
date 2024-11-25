import ServerData from '@/components/ServerData/ServerData';
import { careerPath, tabOf } from '@/lib/career';
import { highlightsPath, profilePath } from '@/lib/stats';
import { pageTitle } from '@/lib/pageTitle';
import Player from './Player';

interface Props {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ tab?: string }>;
}

/** Their name is the name of the page. */
export const generateMetadata = async ({ params }: Props) => pageTitle(decodeURIComponent((await params).username));

export default async function PlayerPage({ params, searchParams }: Props) {
  const username = decodeURIComponent((await params).username);
  const tab = tabOf((await searchParams).tab);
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
