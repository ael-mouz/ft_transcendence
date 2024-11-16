import { titled } from '@/lib/pageTitle';

export const generateMetadata = titled('trails.name');

export default function TrailsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
