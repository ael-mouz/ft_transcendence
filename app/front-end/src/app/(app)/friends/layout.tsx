import { titled } from '@/lib/pageTitle';

export const generateMetadata = titled('access.title.friends');

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return children;
}
