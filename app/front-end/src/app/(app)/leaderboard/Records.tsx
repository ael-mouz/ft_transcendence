'use client';

import Link from 'next/link';
import Avatar from '@/components/Avatar/Avatar';
import Loader from '@/components/Loader/Loader';
import Figures from '@/components/stats/Figures';
import { formatRecord } from '@/components/stats/records';
import statStyles from '@/components/stats/stats.module.css';
import usePageData from '@/lib/pageData';
import { formatDay, formatNumber, type PlatformStatistics } from '@/lib/stats';
import { useTimeZone } from '@/lib/timeZone';
import { t } from '@/lib/text';
import styles from './styles.module.css';

const names = [
  'longest_rally_won',
  'top_ball_speed',
  'fastest_win',
  'biggest_comeback',
  'best_run',
  'most_hits',
  'most_distance',
] as const;

const totals = ['matches', 'practice_matches', 'players', 'points', 'hits'] as const;
const totalNames = {
  matches: 'stats.platform.matches',
  practice_matches: 'stats.platform.practice',
  players: 'stats.platform.players',
  points: 'stats.platform.points',
  hits: 'stats.platform.hits',
} as const;

/** What everybody has done together, and who did it best. */
export default function Records() {
  const timeZone = useTimeZone();
  const { data, failed } = usePageData<PlatformStatistics>('statistics/platform');
  if (failed) return <p className="empty">{t('stats.platform.failed')}</p>;
  if (!data) return <Loader label={t('stats.platform.loading')} />;

  return (
    <div className={styles.records}>
      <section className="panel">
        <Figures figures={totals.map((name) => ({ label: t(totalNames[name]), value: formatNumber(data[name]) }))} />
      </section>
      <section className="panel gilded">
        <table className={statStyles.table}>
          <thead>
            <tr>
              <th scope="col">{t('stats.platform.record')}</th>
              <th scope="col">{t('stats.platform.holder')}</th>
              <th scope="col" className={statStyles.wide}>
                {t('stats.platform.date')}
              </th>
            </tr>
          </thead>
          <tbody>
            {names.map((name) => {
              const record = data.records[name];
              return (
                <tr key={name}>
                  <th scope="row">
                    <span className={statStyles.note}>{t(`stats.record.${name}`)}</span>
                    {record ? (
                      <Link href={`/match/${record.match_id}`} className="honor" title={t('stats.platform.view')}>
                        {formatRecord(name, record.value)}
                      </Link>
                    ) : (
                      '–'
                    )}
                  </th>
                  <td>
                    {record ? (
                      <Link href={`/profile/${record.username}`} className={statStyles.player}>
                        <Avatar src={record.image_url} />
                        <span className="truncate">{record.username}</span>
                      </Link>
                    ) : (
                      <span className={statStyles.quiet}>{t('stats.platform.open')}</span>
                    )}
                  </td>
                  <td className={`${statStyles.wide} ${statStyles.quiet}`}>
                    {record && formatDay(record.date, timeZone)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <p className={statStyles.note}>{t('stats.realSize')}</p>
    </div>
  );
}
