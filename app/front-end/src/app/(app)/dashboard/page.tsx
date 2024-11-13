import ServerData from '@/components/ServerData/ServerData';
import { highlightsPath } from '@/lib/stats';
import Dashboard from './Dashboard';

export default function DashboardPage() {
  return (
    <ServerData load={(get) => Promise.all([get('dashboard'), get(highlightsPath())])}>
      <Dashboard />
    </ServerData>
  );
}
