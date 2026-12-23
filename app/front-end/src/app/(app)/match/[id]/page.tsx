import ServerData from '@/components/ServerData/ServerData';
import { matchPath } from '@/lib/stats';
import Match from './Match';

export default function MatchPage({ params: { id } }: { params: { id: string } }) {
  return (
    <ServerData load={(get) => get(matchPath(id))}>
      <Match id={id} />
    </ServerData>
  );
}
