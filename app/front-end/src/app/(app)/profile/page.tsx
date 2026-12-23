import ServerData from '@/components/ServerData/ServerData';
import { careerPath, tabOf } from '@/lib/career';
import { highlightsPath } from '@/lib/stats';
import MyProfile from './MyProfile';
import { titled } from '@/lib/pageTitle';

export const generateMetadata = titled('nav.career');

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = tabOf((await searchParams).tab);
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
