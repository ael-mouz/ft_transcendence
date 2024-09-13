'use client';

import styles from './style.module.css';
import GameHistoryCard from '../../components/table';
import { Line } from 'react-chartjs-2';
import { Chart } from 'chart.js/auto';
import Cookies from 'js-cookie';
import { useState, useEffect } from 'react';
import { ChartData } from 'chart.js';
import { chartColors, lineOptions, lineStyle } from '@/lib/chartTheme';
import { LineController } from 'chart.js/auto';
import { useRouter } from 'next/navigation';
import { Dropdown } from 'react-bootstrap';
import { ExportMinutes } from '@/components/exportMatch';
import { ExportCSV } from '../../components/export';
import { serverUnreachable, sessionExpired } from '@/utils/notify';
import { CategoryScale, LinearScale, Title, Legend, Tooltip, PointElement, LineElement } from 'chart.js';
import Loader from '@/components/Loader/Loader';

interface TotalMinutes {
  months: string[];
  minutes_months: number[];
}

interface Matches {
  match_id: number;
  score_user_one: number;
  score_user_two: number;
  match_start: string;
  match_end: string;
  tackle_user_one: number;
  tackle_user_two: number;
  user_one: number;
  user_two: number;
}

interface UserData {
  username: string;
  email: string;
  image_url: string;
  first_name: string | null;
  last_name: string | null;
  matches_as_user_one: Matches[];
  matches_as_user_two: Matches[];
  total_minutes: TotalMinutes;
}

interface GameReport {
  username: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  matches_as_user_one: Matches[];
  matches_as_user_two: Matches[];
  minutes_per_day: [number, number, number][];
}

interface GameData {
  image: string;
  player: string;
  score: number;
  date: string;
  result: 'WIN' | 'LOSS';
}

interface minutes_months {
  month: number;
  day: number;
  minutes: number;
}

function formatDate(str: string): string {
  const date = new Date(str);
  const dateOptions: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };
  const timeOptions: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: 'numeric', hour12: true };
  const newTime: string = Intl.DateTimeFormat('en-US', timeOptions).format(date);
  const newDate: string = Intl.DateTimeFormat('en-US', dateOptions).format(date);
  return `${newDate}, ${newTime}`;
}

export default function Dashboard() {
  const [dashboardData, setDashboardData] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [csvData, setCsvData] = useState<UserData | null>(null);

  const router = useRouter();
  const gameData: GameData[] = [];
  const gameCsv: GameData[] = [];
  let mappedData: minutes_months[] = [];
  useEffect(() => {
    const fetchData = async () => {
      const access = Cookies.get('access');
      if (access) {
        try {
          const csrftoken = Cookies.get('csrftoken') || '';
          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/dashboard`, {
            headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
          });
          if (response.ok) {
            const data = await response.json();
            setDashboardData(data);
          } else if (response.status === 401) {
            sessionExpired();
          } else {
            // console.error(`Error : ${response.status}`);
          }
        } catch (error) {
          serverUnreachable();
        }
      } else {
        sessionExpired();
      }
      setIsLoading(false);
    };
    fetchData();
  }, []);

  if (dashboardData) {
    dashboardData.matches_as_user_one.forEach((match) => {
      gameData.push({
        image: dashboardData.image_url,
        player: dashboardData.username,
        score: match.score_user_one,
        date: formatDate(match.match_start),
        result: match.score_user_one > match.score_user_two ? 'WIN' : 'LOSS',
      });
    });

    dashboardData.matches_as_user_two.forEach((match) => {
      gameData.push({
        image: dashboardData.image_url,
        player: dashboardData.username,
        score: match.score_user_two,
        date: formatDate(match.match_start),
        result: match.score_user_two > match.score_user_one ? 'WIN' : 'LOSS',
      });
    });
  }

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
    const data: UserData = await fetchDataForCsv(value);
    if (data) {
      data.matches_as_user_one.forEach((match) => {
        gameCsv.push({
          image: data.image_url,
          player: data.username,
          score: match.score_user_one,
          date: match.match_start,
          result: match.score_user_one > match.score_user_two ? 'WIN' : 'LOSS',
        });
      });
      data.matches_as_user_two.forEach((match) => {
        gameCsv.push({
          image: data.image_url,
          player: data.username,
          score: match.score_user_two,
          date: match.match_start,
          result: match.score_user_two > match.score_user_one ? 'WIN' : 'LOSS',
        });
      });
    }
    ExportCSV(gameCsv, 'game_history_' + value + '.csv');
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

  const chartLabels = dashboardData?.total_minutes.months || [];
  const chartData = dashboardData?.total_minutes.minutes_months || [];

  Chart.register(CategoryScale, LinearScale, Title, Legend, Tooltip, LineController, PointElement, LineElement);

  const labels: string[] = chartLabels;
  const data: ChartData<'line'> = {
    labels,
    datasets: [
      {
        label: 'Minutes played',
        data: chartData,
        ...lineStyle(chartColors.win),
      },
    ],
  };
  const wins = gameData.filter((game) => game.result === 'WIN').length;

  return (
    <div className="page">
      <section className={`panel gilded ${styles.hero}`}>
        <h1 className={styles.greeting}>
          Your serve
          {dashboardData && <span className="truncate">{dashboardData.username}</span>}
        </h1>
        {gameData.length > 0 ? (
          <p className={styles.record}>
            {wins} won, {gameData.length - wins} lost so far. First to seven takes the next one.
          </p>
        ) : isLoading ? (
          <p className={styles.record}>First to seven takes it.</p>
        ) : (
          <p className={styles.record}>Your first match is waiting. First to seven takes it.</p>
        )}
        <button type="button" className={`button ${styles.play}`} onClick={clickButton}>
          Play
        </button>
      </section>

      <div className={styles.grid}>
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Match history</h2>
            <Dropdown align="end">
              <Dropdown.Toggle as="button" type="button" bsPrefix="button quiet small">
                Export CSV
              </Dropdown.Toggle>
              <Dropdown.Menu>
                <Dropdown.Item onClick={() => handleDropdownSelect('day')}>Today</Dropdown.Item>
                <Dropdown.Item onClick={() => handleDropdownSelect('month')}>This month</Dropdown.Item>
                <Dropdown.Item onClick={() => handleDropdownSelect('year')}>This year</Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </div>
          {isLoading ? <Loader label="Loading your matches" /> : <GameHistoryCard data={gameData} />}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Minutes played per month</h2>
            <Dropdown align="end">
              <Dropdown.Toggle as="button" type="button" bsPrefix="button quiet small">
                Export CSV
              </Dropdown.Toggle>
              <Dropdown.Menu>
                <Dropdown.Item onClick={() => handleDropdownSelect2('month')}>This month</Dropdown.Item>
                <Dropdown.Item onClick={() => handleDropdownSelect2('3_months')}>Last 3 months</Dropdown.Item>
                <Dropdown.Item onClick={() => handleDropdownSelect2('year')}>Last year</Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </div>
          <div className={styles.chart}>
            {isLoading ? <Loader label="Loading your play time" /> : <Line options={lineOptions()} data={data} />}
          </div>
        </section>
      </div>
    </div>
  );
}
