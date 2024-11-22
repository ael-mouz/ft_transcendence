'use client';

import styles from './style.module.css';
import MatchHistory, { MatchRow } from '@/components/table';
import Cookies from 'js-cookie';
import type { ChartData } from 'chart.js';
import { chartColors, lineOptions, lineStyle } from '@/lib/chartTheme';
import { useRouter } from 'next/navigation';
import { Dropdown } from 'react-bootstrap';
import { ExportMinutes } from '@/components/exportMatch';
import { ExportCSV } from '@/components/export';
import { serverUnreachable, sessionExpired } from '@/utils/notify';
import { errorFor } from '@/lib/errors';
import usePageData from '@/lib/pageData';
import LineChart from '@/components/LineChart/LineChart';
import Highlights from '@/components/stats/Highlights';
import ErrorScreen from '@/components/ErrorScreen/ErrorScreen';
import Loader from '@/components/Loader/Loader';
import { monthName } from '@/lib/names';
import { t } from '@/lib/text';

interface TotalMinutes {
  months: string[];
  minutes_months: number[];
}

interface UserData {
  username: string;
  recent_matches: MatchRow[];
  win_games: number;
  lose_games: number;
  total_minutes: TotalMinutes;
}

interface GameReport {
  username: string;
  matches: MatchRow[];
  minutes_per_day: [number, number, number][];
}

interface minutes_months {
  month: number;
  day: number;
  minutes: number;
}

export default function Dashboard() {
  const { data: dashboardData, status, failed } = usePageData<UserData>('dashboard');
  const isLoading = !dashboardData && !failed;
  const router = useRouter();
  let mappedData: minutes_months[] = [];

  const fetchDataForCsv = async (period: string) => {
    const access = Cookies.get('access');
    if (!access) return;
    try {
      const csrftoken = Cookies.get('csrftoken') || '';
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/game-stats-report`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${access}`,
          'Content-Type': 'application/json',
          'X-CSRFToken': csrftoken,
        },
        body: JSON.stringify({ period }),
      });
      if (response.ok) {
        const data = await response.json();
        return data;
      } else if (response.status === 401) {
        sessionExpired();
      } else {
        // console.error(`Error : ${response.status}`);
      }
      return null;
    } catch (error) {
      serverUnreachable();
    }
  };

  const handleDropdownSelect = async (value: string) => {
    const data: GameReport | null = await fetchDataForCsv(value);
    if (data) ExportCSV(data.username, data.matches, 'game_history_' + value + '.csv');
  };

  const handleDropdownSelect2 = async (value: string) => {
    const data: GameReport = await fetchDataForCsv(value);
    if (data) {
      mappedData = data.minutes_per_day.map(([month, day, minutes]) => ({
        day,
        month,
        minutes,
      }));
    }
    ExportMinutes(mappedData, 'game_stats_' + value + '_' + new Date().getFullYear() + '.csv');
  };

  function clickButton() {
    router.push('/game');
  }

  const chartLabels = dashboardData?.total_minutes.months.map(monthName) ?? [];
  const chartData = dashboardData?.total_minutes.minutes_months || [];

  const labels: string[] = chartLabels;
  const data: ChartData<'line'> = {
    labels,
    datasets: [
      {
        label: t('dashboard.minutes'),
        data: chartData,
        ...lineStyle(chartColors.win),
      },
    ],
  };

  if (failed) return <ErrorScreen code={errorFor(status)} />;

  return (
    <div className="page">
      <section className={`panel gilded crowned ${styles.hero}`}>
        <h1 className={styles.greeting}>
          {t('dashboard.greeting')}
          {dashboardData && <span className="truncate">{dashboardData.username}</span>}
        </h1>
        {dashboardData && dashboardData.recent_matches.length > 0 ? (
          <p className={styles.record}>
            {t('dashboard.record', { wins: dashboardData.win_games, losses: dashboardData.lose_games })}
          </p>
        ) : isLoading ? (
          <p className={styles.record}>{t('dashboard.firstTo')}</p>
        ) : (
          <p className={styles.record}>{t('dashboard.first')}</p>
        )}
        <button type="button" className={'button hero'} onClick={clickButton}>
          {t('dashboard.play')}
        </button>
      </section>

      {isLoading ? (
        <Loader label={t('dashboard.loading')} />
      ) : (
        <div className={styles.grid}>
          <div className={styles.full}>
            <Highlights />
          </div>
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">{t('history.title')}</h2>
              <Dropdown align="end">
                <Dropdown.Toggle as="button" type="button" bsPrefix="button quiet small">
                  {t('dashboard.export')}
                </Dropdown.Toggle>
                <Dropdown.Menu>
                  <Dropdown.Item onClick={() => handleDropdownSelect('day')}>{t('dashboard.today')}</Dropdown.Item>
                  <Dropdown.Item onClick={() => handleDropdownSelect('month')}>
                    {t('dashboard.thisMonth')}
                  </Dropdown.Item>
                  <Dropdown.Item onClick={() => handleDropdownSelect('year')}>{t('dashboard.thisYear')}</Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </div>
            <MatchHistory matches={dashboardData?.recent_matches ?? []} />
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">{t('dashboard.minutesPerMonth')}</h2>
              <Dropdown align="end">
                <Dropdown.Toggle as="button" type="button" bsPrefix="button quiet small">
                  {t('dashboard.export')}
                </Dropdown.Toggle>
                <Dropdown.Menu>
                  <Dropdown.Item onClick={() => handleDropdownSelect2('month')}>
                    {t('dashboard.thisMonth')}
                  </Dropdown.Item>
                  <Dropdown.Item onClick={() => handleDropdownSelect2('3_months')}>
                    {t('dashboard.last3Months')}
                  </Dropdown.Item>
                  <Dropdown.Item onClick={() => handleDropdownSelect2('year')}>{t('dashboard.lastYear')}</Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </div>
            <div className={styles.chart}>
              <LineChart options={lineOptions()} data={data} />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
