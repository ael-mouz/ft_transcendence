'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import ErrorScreen from '@/components/ErrorScreen/ErrorScreen';
import Loader from '@/components/Loader/Loader';
import NavBar from '@/components/NavBar/NavBar';
import MatchHistory from '@/components/table';
import { errorFor } from '@/lib/errors';
import usePageData from '@/lib/pageData';
import { statisticsPath, type PlayerStatistics } from '@/lib/stats';
import { useTimeZone } from '@/lib/timeZone';
import { t } from '@/lib/text';
import Opponents from './Opponents';
import Overview from './Overview';
import PlayStyle from './PlayStyle';
import styles from './styles.module.css';

const modes = ['ranked', 'online', 'tournament', 'computer'] as const;
const periods = ['all', '90', '30', '7'] as const;
const tabs = ['overview', 'style', 'opponents', 'history'] as const;
const tabNames = tabs.map((tab) => t(`stats.page.${tab}`));

export default function Statistics() {
  const player = useSearchParams().get('player');
  const [mode, setMode] = useState<string>('ranked');
  const [period, setPeriod] = useState<string>('all');
  const [tab, setTab] = useState(tabNames[0]);
  const { data, status, failed } = usePageData<PlayerStatistics>(statisticsPath(useTimeZone(), player, mode, period));

  // While other matches load, the ones before stay on the page
  const last = useRef<{ player: string | null; data: PlayerStatistics } | null>(null);
  useEffect(() => {
    if (data) last.current = { player, data };
  }, [data, player]);
  const shown = data ?? (last.current?.player === player ? last.current.data : null);

  if (status === 404)
    return (
      <ErrorScreen
        code="404"
        message={t('stats.noPlayer', { name: player ?? '' })}
        link={{ href: '/leaderboard', label: t('error.players') }}
      />
    );
  if (failed) return <ErrorScreen code={errorFor(status)} />;
  if (!shown) return <Loader size="page" label={t('stats.page.loading')} />;

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">
          {player ? (
            <Link href={`/profile/${encodeURIComponent(player)}`} className={styles.owner}>
              {t('stats.page.of', { name: shown.username })}
            </Link>
          ) : (
            t('stats.page.title')
          )}
        </h1>
        <div className={styles.filters}>
          <label className="field">
            <span>{t('stats.page.mode')}</span>
            <select className="text-input" value={mode} onChange={(event) => setMode(event.target.value)}>
              {modes.map((value) => (
                <option key={value} value={value}>
                  {t(`stats.mode.${value}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('stats.page.period')}</span>
            <select className="text-input" value={period} onChange={(event) => setPeriod(event.target.value)}>
              {periods.map((value) => (
                <option key={value} value={value}>
                  {t(`stats.period.${value}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className={styles.tabs}>
        <NavBar options={tabNames} setChoosenTab={setTab} />
      </div>
      <div className={data ? undefined : styles.stale} aria-busy={!data}>
        {shown.results.played === 0 ? (
          <section className="panel">
            <p className="empty">{t('stats.page.empty')}</p>
          </section>
        ) : (
          <>
            {tab === tabNames[0] && <Overview data={shown} mine={!player} predict={!player && mode === 'ranked'} />}
            {tab === tabNames[1] && <PlayStyle data={shown} mine={!player} />}
            {tab === tabNames[2] && <Opponents data={shown} />}
            {tab === tabNames[3] && (
              <section className="panel">
                <MatchHistory matches={shown.matches} />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
