export type AchievementType = 'match' | 'tournament' | 'career';

interface AchievementDetails {
  title: string;
  description: string;
  image: string;
}

const badge = (file: string) => `/assets/images/badges/${file}`;

/* The rules that unlock these are in the back end, in game/achievements.py. */
export const achievementDetails: Record<string, AchievementDetails> = {
  first_win: {
    title: 'First blood',
    description: 'Win your first online match',
    image: badge('first_win.svg'),
  },
  speedy: {
    title: 'Speedy victory',
    description: 'Win a match 7–0 within three minutes',
    image: badge('speedy.webp'),
  },
  win20: { title: 'Twenty wins', description: 'Win 20 matches', image: badge('win20.webp') },
  king: {
    title: 'Table king / queen',
    description: 'Win ten matches in a row',
    image: badge('king.webp'),
  },
  early: {
    title: 'Early bird',
    description: 'Win a quarter-final within three minutes',
    image: badge('early.webp'),
  },
  front: {
    title: 'Frontrunner',
    description: 'Win a tournament final within five minutes',
    image: badge('front.webp'),
  },
  champion: { title: 'Champion', description: 'Win a tournament', image: badge('champion.svg') },
  unstoppable: {
    title: 'Unstoppable force',
    description: 'Win a tournament at the highest ball speed',
    image: badge('unstoppable.webp'),
  },
  veteran: { title: 'Veteran', description: 'Play 50 online matches', image: badge('veteran.svg') },
  rally: { title: 'Rally master', description: 'Hit the ball 500 times', image: badge('rally.svg') },
  squad: { title: 'Squad up', description: 'Make five friends', image: badge('squad.svg') },
  level5: { title: 'Rising star', description: 'Reach level 5', image: badge('level5.svg') },
};
