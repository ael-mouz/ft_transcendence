import 'chart.js/auto';
import { Line } from 'react-chartjs-2';
import { chartColors, lineOptions, lineStyle } from '@/lib/chartTheme';
import MatchHistory, { MatchRow } from './table';
import { achievementDetails } from '@/lib/achievements';
import styles from './styles/profileView.module.css';
import Avatar from '@/components/Avatar/Avatar';

interface Profile {
  id: number;
  username: string;
  first_name: string | null;
  last_name: string | null;
  intro: string | null;
  quote: string | null;
  rank: string | null;
  level: number | null;
  score: number | null;
  location: string | null;
  total_games: number;
  win_games: number;
  lose_games: number;
  image_url: string | null;
  monthly_stats: { months: string[]; win: number[]; lose: number[] };
  recent_matches: MatchRow[];
  /** Names of the unlocked achievements, latest first. */
  achievements: string[];
  /** Only on another player's profile: your matches against them. */
  head_to_head?: { won: number; lost: number } | null;
}

interface Props {
  profile: Profile;
  actions: React.ReactNode;
}

const share = (part: number, total: number) => (total ? ((part / total) * 100).toFixed(1) : '0.0') + '%';

/** The player card shared by "my profile" and other players' profiles. */
export default function ProfileView({ profile, actions }: Props) {
  const level = profile.level ?? 0;
  const progress = Math.round((level % 1) * 100);
  const badges = profile.achievements.filter((name) => name in achievementDetails);
  const duels = profile.head_to_head;
  const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ');

  return (
    <div className="page">
      <section className={`panel gilded ${styles.header}`}>
        <div className={styles.portrait}>
          <Avatar className="" src={profile.image_url} alt="" />
          <span className={styles.level}>{Math.floor(level)}</span>
        </div>
        <div className={styles.identity}>
          <h1 className={`page-title ${styles.name}`}>{profile.username}</h1>
          <p className={styles.meta}>
            {fullName}
            {fullName && profile.location ? ', ' : ''}
            {profile.location}
          </p>
          <div className={styles.actions}>{actions}</div>
        </div>
        <dl className={styles.honors}>
          <div>
            <dt>Rank</dt>
            <dd>{profile.rank || '–'}</dd>
          </div>
          <div>
            <dt>Score</dt>
            <dd>{profile.score ?? 0}</dd>
          </div>
        </dl>
      </section>

      <div className={styles.grid}>
        <section className="panel">
          <h2 className="panel-title">About</h2>
          {profile.quote && <blockquote className={styles.quote}>{profile.quote}</blockquote>}
          <p className={styles.intro}>{profile.intro || 'No bio yet.'}</p>
          <div className={styles.levelRow}>
            <span>Level {Math.floor(level)}</span>
            <span>{progress}% to next</span>
          </div>
          <div
            className={styles.track}
            role="progressbar"
            aria-label="Progress to next level"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
        </section>

        <section className="panel">
          <h2 className="panel-title">Matches</h2>
          <dl className={styles.figures}>
            <div>
              <dt>Played</dt>
              <dd>{profile.total_games}</dd>
            </div>
            <div>
              <dt>Won</dt>
              <dd>{share(profile.win_games, profile.total_games)}</dd>
            </div>
            <div>
              <dt>Lost</dt>
              <dd>{share(profile.lose_games, profile.total_games)}</dd>
            </div>
            {duels && duels.won + duels.lost > 0 && (
              <div>
                <dt>You against them</dt>
                <dd>
                  {duels.won}–{duels.lost}
                </dd>
              </div>
            )}
          </dl>
          <div className={styles.chart}>
            <Line
              options={lineOptions(true)}
              data={{
                labels: profile.monthly_stats?.months ?? [],
                datasets: [
                  { label: 'Won', data: profile.monthly_stats?.win ?? [], ...lineStyle(chartColors.win) },
                  { label: 'Lost', data: profile.monthly_stats?.lose ?? [], ...lineStyle(chartColors.loss) },
                ],
              }}
            />
          </div>
        </section>

        <section className="panel">
          <h2 className="panel-title">Achievements</h2>
          {badges.length > 0 ? (
            <ul className={styles.badges}>
              {badges.map((name) => (
                <li key={name} title={achievementDetails[name].description}>
                  <img src={achievementDetails[name].image} alt="" />
                  <span>{achievementDetails[name].title}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">None unlocked yet.</p>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Latest matches</h2>
          </div>
          <MatchHistory matches={profile.recent_matches} empty="No matches yet." />
        </section>
      </div>
    </div>
  );
}
