import { redirect } from 'next/navigation';

/** Badges are part of the career now. Older notifications still lead here. */
export default function AchievementsPage() {
  redirect('/profile?tab=badges');
}
