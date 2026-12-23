import ServerData from '@/components/ServerData/ServerData';
import { highlightsPath } from '@/lib/stats';
import Dashboard from './Dashboard';
import { titled } from '@/lib/pageTitle';

export const generateMetadata = titled('access.title.home');

export default function DashboardPage() {
  return (
    <ServerData load={(get) => Promise.all([get('dashboard'), get(highlightsPath())])}>
      <Dashboard />
    </ServerData>
  );
}
