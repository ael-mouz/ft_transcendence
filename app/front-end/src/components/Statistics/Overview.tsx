'use client';

import { useState } from 'react';
import Figures from '@/components/stats/Figures';
import Form, { describeStreak } from '@/components/stats/Form';
import Activity from '@/components/stats/Activity';
import { recordFigure } from '@/components/stats/records';
import statStyles from '@/components/stats/stats.module.css';
import { FuturePredictionGraph } from '@/components/statistics/graph';
import LineChart from '@/components/LineChart/LineChart';
import { chartColors, lineOptions, lineStyle } from '@/lib/chartTheme';
import usePageData from '@/lib/pageData';
import {
  formatDay,
  formatDuration,
  formatNumber,
  formatShare,
  type PlayerStatistics,
  type RecordName,
  type Split,
} from '@/lib/stats';
import { useTimeZone } from '@/lib/timeZone';
import { t, type TextKey } from '@/lib/text';
import type { PredictionsData } from '@/lib/StatisticsPageTypes/StatisticsPageTypes';
import styles from './styles.module.css';

const records: RecordName[] = [
  'longest_rally_won',
  'top_ball_speed',
  'fastest_win',
  'biggest_comeback',
  'best_run',
  'fastest_point',
  'longest_match',
  'most_hits',
  'most_distance',
];

interface Props {
  data: PlayerStatistics;
  mine: boolean;
  /** Only your own ranked scores can be predicted. */
  predict: boolean;
}

export default function Overview({ data, mine, predict }: Props) {
  const { results, form, tournaments } = data;
  const figures = records.map((name) => recordFigure(name, data.records[name])).filter(Boolean);

  return (
    <div className={styles.grid}>
      <section className={`panel gilded ${styles.summary} ${styles.full}`}>
        <div className={styles.rate}>
          <h2>{t('stats.page.winRate')}</h2>
          <p>{formatShare(results.win_rate)}</p>
        </div>
        <div className={styles.breakdown}>
          <div className={styles.split} aria-hidden>
            <span className={styles.winBar} style={{ flexGrow: results.wins }} />
            <span className={styles.lossBar} style={{ flexGrow: results.losses }} />
          </div>
          <dl className={styles.totals}>
            <div className={styles.winKey}>
              <dt>{t('stats.page.wins')}</dt>
              <dd>{results.wins}</dd>
            </div>
            <div className={styles.lossKey}>
              <dt>{t('stats.page.losses')}</dt>
              <dd>{results.losses}</dd>
            </div>
            <div>
              <dt>{t('stats.page.time')}</dt>
              <dd>{formatDuration(results.seconds)}</dd>
            </div>
            <div>
              <dt>{t('stats.streak.title')}</dt>
              <dd>{describeStreak(results.streak)}</dd>
            </div>
          </dl>
          <Form matches={form} />
        </div>
      </section>

      <section className={`panel ${styles.full}`}>
        <Figures
          figures={[
            {
              label: t('stats.page.averageScore'),
              value: `${formatNumber(results.average_score)}–${formatNumber(results.average_conceded)}`,
            },
            { label: t('stats.page.points'), value: `${results.points_for}–${results.points_against}` },
            { label: t('stats.page.perMatch'), value: formatDuration(results.average_seconds) },
            {
              label: t('stats.page.close'),
              value: t('stats.style.outOf', { part: results.close_wins, whole: results.close }),
              note: t('stats.page.closeNote'),
            },
            { label: t('stats.page.shutouts'), value: results.shutouts },
            {
              label: t('stats.highlights.bestStreak'),
              value: results.streak.best,
            },
            results.forfeit_wins + results.forfeit_losses > 0 && {
              label: t('stats.page.forfeits'),
              value: `${results.forfeit_wins}–${results.forfeit_losses}`,
            },
            results.experience > 0 && {
              label: t('stats.page.experience'),
              value: formatNumber(results.experience),
            },
          ]}
        />
      </section>

      <div className={styles.column}>
        <Progress progress={data.progress} />

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">{t(mine ? 'stats.page.activity' : 'stats.page.activityOf')}</h2>
          </div>
          <Activity activity={data.activity} />
        </section>
        {predict && <Prediction />}
      </div>

      <div className={styles.column}>
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">{t('stats.page.records')}</h2>
          </div>
          <Figures figures={figures} />
        </section>

        <Splits splits={data.splits} />
        {tournaments.played > 0 && (
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">{t('stats.page.tournaments')}</h2>
            </div>
            <Figures
              figures={[
                { label: t('stats.page.tournamentsPlayed'), value: tournaments.played },
                { label: t('stats.page.semiFinals'), value: tournaments.semi_finals },
                { label: t('stats.page.finals'), value: tournaments.finals },
                {
                  label: t('stats.page.tournamentsWon'),
                  value: <span className="honor">{tournaments.won}</span>,
                },
              ]}
            />
          </section>
        )}
      </div>
    </div>
  );
}

function Prediction() {
  // Working out the prediction takes the back end much longer than all the rest
  const { data, failed } = usePageData<PredictionsData>('statistics/predictions');
  return <FuturePredictionGraph isLoading={!data && !failed} futurePredictions={data?.future_predictions ?? []} />;
}

function Progress({ progress }: { progress: PlayerStatistics['progress'] }) {
  const levels = progress.matches.filter(({ level }) => level !== null);
  const lines = {
    [t('stats.page.progressRate')]: progress.matches.map((match) => [match.date, match.win_rate]),
    [t('stats.page.progressLevel')]: levels.map((match) => [match.date, match.level]),
    [t('stats.page.progressRank')]: progress.ranks.map(({ day, rank }) => [`${day}T12:00`, rank]),
  } as Record<string, [string, number][]>;
  // Practice has no level or rank
  const names = Object.keys(lines).filter((line, index) => index === 0 || lines[line].length > 1);
  const [chosen, setName] = useState(names[0]);
  const name = names.includes(chosen) ? chosen : names[0];
  const points = lines[name];
  const timeZone = useTimeZone();
  const isRank = name === t('stats.page.progressRank');

  return (
    <section className="panel">
      <div className={`panel-head ${styles.wrap}`}>
        <h2 className="panel-title">{t('stats.page.progress')}</h2>
        <div className={styles.choice}>
          {names.map((option) => (
            <button
              key={option}
              type="button"
              className="button quiet small"
              aria-pressed={option === name}
              onClick={() => setName(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      {points.length > 1 ? (
        <>
          <div className={statStyles.chart}>
            <LineChart
              options={lineOptions(false, {
                x: { ticks: { maxTicksLimit: 5, maxRotation: 0 } },
                // The best rank is the smallest number, and belongs at the top
                y: isRank ? { reverse: true, ticks: { precision: 0 } } : {},
              })}
              data={{
                labels: points.map(([date]) => formatDay(date, timeZone)),
                datasets: [
                  {
                    label: name,
                    data: points.map(([, value]) => value),
                    ...lineStyle(chartColors.win),
                    tension: 0,
                    pointRadius: points.length > 30 ? 0 : 4,
                  },
                ],
              }}
            />
          </div>
          {isRank && <p className={statStyles.note}>{t('stats.page.rankNote')}</p>}
        </>
      ) : (
        <p className="empty">{t('stats.page.progressEmpty')}</p>
      )}
    </section>
  );
}

// The speed at a serve for the three settings, in table units a second
const ballName = (speed: number): TextKey =>
  speed < 6 ? 'stats.ball.slow' : speed < 10 ? 'stats.ball.normal' : 'stats.ball.fast';

function Splits({ splits }: { splits: PlayerStatistics['splits'] }) {
  const rows: [string, Split<unknown>][] = [
    ...splits.modes.map((split): [string, Split<unknown>] => [t(`stats.mode.${split.name}` as TextKey), split]),
    // The computer's levels each have a speed of their own
    ...(splits.levels.length ? [] : splits.ball_speeds).map((split): [string, Split<unknown>] => [
      t(ballName(split.name)),
      split,
    ]),
    ...splits.levels.map((split): [string, Split<unknown>] => [t(`stats.level.${split.name}` as TextKey), split]),
  ];

  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">{t('stats.page.splits')}</h2>
      </div>
      <table className={statStyles.table}>
        <thead>
          <tr>
            <th scope="col">{t('stats.page.mode')}</th>
            <th scope="col">{t('stats.page.played')}</th>
            <th scope="col">{t('stats.page.wins')}</th>
            <th scope="col">{t('stats.page.winRate')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, split]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{split.played}</td>
              <td>{split.wins}</td>
              <td>{formatShare(split.win_rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
