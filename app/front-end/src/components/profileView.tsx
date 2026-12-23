'use client';

import LineChart from '@/components/LineChart/LineChart';
import { chartColors, lineOptions, lineStyle } from '@/lib/chartTheme';
import MatchHistory, { MatchRow } from './table';
import { achievementText, badgeImages, isAchievement } from '@/lib/achievements';
import styles from './styles/profileView.module.css';
import Highlights from '@/components/stats/Highlights';
import Crest from '@/components/Crest/Crest';
import Meter from '@/components/Meter/Meter';
import Loader from '@/components/Loader/Loader';
import Badges from '@/components/Career/Badges';
import CareerTabs, { TabLink, useCareerTab } from '@/components/Career/CareerTabs';
import Ladders from '@/components/Career/Ladders';
import MatchList from '@/components/Career/MatchList';
import { Career, careerPath } from '@/lib/career';
import usePageData from '@/lib/pageData';
import { placeName } from '@/lib/names';
import { formatShare } from '@/lib/stats';
import { t } from '@/lib/text';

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
  isMe?: boolean;
}

const share = (part: number, total: number) => formatShare(total ? Math.round((1000 * part) / total) / 10 : 0);

/** A player's career: their ranks, matches and badges. For "my profile" and the profiles of others. */
export default function ProfileView({ profile, actions, isMe = false }: Props) {
  const tab = useCareerTab();
  const player = isMe ? null : profile.username;
  const { data: career, failed } = usePageData<Career>(careerPath(player));
  const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ');

  return (
    <div className="page">
      <section className={`panel gilded crowned ${styles.header}`}>
        <Crest className={styles.crest} src={profile.image_url} level={profile.level ?? 0} />
        <div className={styles.identity}>
          <h1 className={`page-title ${styles.name}`}>{profile.username}</h1>
          <p className={styles.meta}>
            <bdi>{fullName}</bdi>
            {fullName && profile.location ? ', ' : ''}
            <bdi>{profile.location && placeName(profile.location)}</bdi>
          </p>
          <div className={styles.actions}>{actions}</div>
        </div>
        {career && <Ladders ranks={career.ranks} />}
      </section>

      <CareerTabs tab={tab} />

      {tab === 'matches' && <MatchList player={player} />}
      {tab === 'badges' &&
        (career ? (
          <Badges badges={career.badges} />
        ) : failed ? (
          <p className="empty">{t('career.loadFailed')}</p>
        ) : (
          <Loader />
        ))}
      {tab === 'overview' && <Overview profile={profile} />}
    </div>
  );
}

function Overview({ profile }: { profile: Profile }) {
  const level = profile.level ?? 0;
  const progress = Math.round((level % 1) * 100);
  const badges = profile.achievements.filter(isAchievement).slice(0, 8);
  const duels = profile.head_to_head;

  return (
    <>
      <div className={styles.highlights}>
        <Highlights player={profile.username} zones />
      </div>

      <div className={styles.grid}>
        <section className="panel">
          <h2 className="panel-title">{t('profile.about')}</h2>
          {profile.quote && (
            <blockquote className={styles.quote} dir="auto">
              {profile.quote}
            </blockquote>
          )}
          <p className={styles.intro} dir="auto">
            {profile.intro || t('profile.noBio')}
          </p>
          <div className={styles.levelRow}>
            <span>{t('profile.level', { level: Math.floor(level) })}</span>
            <span>{t('profile.toNext', { progress })}</span>
          </div>
          <Meter value={progress} max={100} label={t('profile.progress')} />
        </section>

        <section className="panel">
          <h2 className="panel-title">{t('profile.matches')}</h2>
          <dl className={styles.figures}>
            <div>
              <dt>{t('profile.played')}</dt>
              <dd>{profile.total_games}</dd>
            </div>
            <div>
              <dt>{t('profile.score')}</dt>
              <dd className="honor">{profile.score ?? 0}</dd>
            </div>
            <div>
              <dt>{t('profile.won')}</dt>
              <dd>{share(profile.win_games, profile.total_games)}</dd>
            </div>
            <div>
              <dt>{t('profile.lost')}</dt>
              <dd>{share(profile.lose_games, profile.total_games)}</dd>
            </div>
            {duels && duels.won + duels.lost > 0 && (
              <div>
                <dt>{t('profile.duels')}</dt>
                <dd>
                  {duels.won}–{duels.lost}
                </dd>
              </div>
            )}
          </dl>
          <div className={styles.chart}>
            <LineChart
              options={lineOptions(true)}
              data={{
                labels: profile.monthly_stats?.months ?? [],
                datasets: [
                  { label: t('profile.won'), data: profile.monthly_stats?.win ?? [], ...lineStyle(chartColors.win) },
                  { label: t('profile.lost'), data: profile.monthly_stats?.lose ?? [], ...lineStyle(chartColors.loss) },
                ],
              }}
            />
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">{t('career.tab.badges')}</h2>
            <TabLink tab="badges">{t('career.allBadges')}</TabLink>
          </div>
          {badges.length > 0 ? (
            <ul className={styles.badges}>
              {badges.map((name) => (
                <li key={name} title={achievementText(name).description}>
                  <img src={badgeImages[name]} alt="" />
                  <span>{achievementText(name).title}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">{t('profile.noBadges')}</p>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">{t('profile.latest')}</h2>
            <TabLink tab="matches">{t('career.allMatches')}</TabLink>
          </div>
          <MatchHistory matches={profile.recent_matches} empty={t('profile.noMatches')} />
        </section>
      </div>
    </>
  );
}
