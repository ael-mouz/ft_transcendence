import Tournament from '../(tournament)/Tournament';
import { titled } from '@/lib/pageTitle';

export const generateMetadata = titled('access.title.tournaments');

export default function () {
  return <Tournament />;
}
