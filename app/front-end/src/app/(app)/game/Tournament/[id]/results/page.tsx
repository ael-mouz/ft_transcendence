import ServerData from '@/components/ServerData/ServerData';
import { resultsPath } from '@/lib/game/results';
import Results from './Results';
import { titled } from '@/lib/pageTitle';

export const generateMetadata = titled('tournament.results');

export default function ResultsPage({ params: { id } }: { params: { id: string } }) {
  return (
    <ServerData load={(get) => get(resultsPath(id))}>
      <Results id={id} />
    </ServerData>
  );
}
