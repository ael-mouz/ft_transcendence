import ServerData from '@/components/ServerData/ServerData';
import { resultsPath } from '@/lib/game/results';
import Results from './Results';

export default function ResultsPage({ params: { id } }: { params: { id: string } }) {
  return (
    <ServerData load={(get) => get(resultsPath(id))}>
      <Results id={id} />
    </ServerData>
  );
}
