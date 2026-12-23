import ServerData from '@/components/ServerData/ServerData';
import { trailsMatchPath } from '@/lib/trails/types';
import TrailsMatch from './TrailsMatch';

export default async function TrailsMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <ServerData load={(get) => get(trailsMatchPath(id))}>
      <TrailsMatch id={id} />
    </ServerData>
  );
}
