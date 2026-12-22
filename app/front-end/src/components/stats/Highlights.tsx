'use client';

import Link from 'next/link';
import usePageData from '@/lib/pageData';
import type { Highlights as HighlightsData } from '@/lib/stats';
import { t } from '@/lib/text';
import Loader from '@/components/Loader/Loader';
import Figures from './Figures';
import Form, { describeStreak } from './Form';
import Zones from './Zones';
import { recordFigure } from './records';
import styles from './Highlights.module.css';

interface Props {
  /** Left out for the player who is signed in. */
  player?: string;
  /** Where on the paddle and the goal the ball goes. */
  zones?: boolean;
}

/** The figures that say most about a player, for the home and profile pages. */
export default function Highlights({ player, zones = false }: Props) {
  const who = player ? `players/${encodeURIComponent(player)}` : 'me';
  const { data, failed } = usePageData<HighlightsData>(`statistics/${who}/highlights`);
  const all = player ? `/statistics?player=${encodeURIComponent(player)}` : '/statistics';

  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">{t('stats.highlights.title')}</h2>
        <Link href={all} className="button quiet small">
          {t('stats.allStatistics')}
        </Link>
      </div>
      {failed ? (
        <p className="empty">{t('stats.loadFailed')}</p>
      ) : !data ? (
        <Loader label={t('stats.page.loading')} />
      ) : data.form.length === 0 ? (
        <p className="empty">{t('stats.highlights.empty')}</p>
      ) : (
        <Content data={data} zones={zones} />
      )}
    </section>
  );
}

function Content({ data, zones }: { data: HighlightsData; zones: boolean }) {
  const { form, streak, this_week: week, play, records, rivals, tournaments } = data;
  return (
    <div className={styles.content}>
      <div className={styles.form}>
        <strong>{describeStreak(streak)}</strong>
        <Form matches={form} />
      </div>
      <Figures
        figures={[
          week.played > 0 && {
            label: t('stats.highlights.week'),
            value: t('stats.highlights.weekValue', week),
          },
          streak.best > 1 && {
            label: t('stats.highlights.bestStreak'),
            value: streak.best,
          },
          recordFigure('longest_rally_won', records.longest_rally_won),
          recordFigure('top_ball_speed', records.top_ball_speed),
          recordFigure('fastest_win', records.fastest_win),
          recordFigure('biggest_comeback', records.biggest_comeback),
          rivals.rival !== null && {
            label: t('stats.highlights.rival'),
            value: <Link href={`/profile/${rivals.rival}`}>{rivals.rival}</Link>,
          },
          tournaments.played > 0 && {
            label: t('stats.highlights.trophies'),
            value: t('stats.highlights.trophiesValue', { won: tournaments.won, played: tournaments.played }),
          },
        ]}
      />
      {zones && play?.hit_zones && play.conceded_zones && (
        <div className={styles.zones}>
          <Zones title={t('stats.style.hitZones')} counts={play.hit_zones} />
          <Zones title={t('stats.style.concededZones')} counts={play.conceded_zones} conceded />
        </div>
      )}
      {!play && <p className={styles.note}>{t('stats.notRecorded')}</p>}
    </div>
  );
}
