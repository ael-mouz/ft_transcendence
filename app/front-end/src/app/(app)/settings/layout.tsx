import { titled } from '@/lib/pageTitle';

export const generateMetadata = titled('access.title.settings');

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
