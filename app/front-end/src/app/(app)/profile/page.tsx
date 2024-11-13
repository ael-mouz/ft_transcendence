import ServerData from '@/components/ServerData/ServerData';
import { careerPath, tabOf } from '@/lib/career';
import { highlightsPath } from '@/lib/stats';
import MyProfile from './MyProfile';

export default function ProfilePage({ searchParams }: { searchParams: { tab?: string } }) {
  const tab = tabOf(searchParams.tab);
  return (
    <ServerData
      load={(get) =>
        Promise.all([
          // The figures are asked for by name, which only the profile tells
          get<{ username: string }>('profile').then(
            (profile) => profile && tab === 'overview' && get(highlightsPath(profile.username)),
          ),
          get(careerPath(null)),
          tab === 'matches' && get(careerPath(null, '/matches')),
        ])
      }
    >
      <MyProfile />
    </ServerData>
  );
}
