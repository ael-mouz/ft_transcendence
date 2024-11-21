import ServerData from '@/components/ServerData/ServerData';
import { matchPath } from '@/lib/stats';
import Match from './Match';
import { titled } from '@/lib/pageTitle';

export const generateMetadata = titled('stats.match.summary');

export default function MatchPage({ params: { id } }: { params: { id: string } }) {
  return (
    <ServerData load={(get) => get(matchPath(id))}>
      <Match id={id} />
    </ServerData>
  );
}
