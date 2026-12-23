'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Crest from '@/components/Crest/Crest';
import ErrorScreen from '@/components/ErrorScreen/ErrorScreen';
import LineChart from '@/components/LineChart/LineChart';
import Loader from '@/components/Loader/Loader';
import When from '@/components/When/When';
import Figures from '@/components/stats/Figures';
import Zones from '@/components/stats/Zones';
import statStyles from '@/components/stats/stats.module.css';
import { chartColors, lineOptions, lineStyle } from '@/lib/chartTheme';
import { errorFor } from '@/lib/errors';
import { arenaText, characterText, styleText } from '@/lib/game/arsenal';
import challenge from '@/lib/game/challenge';
import usePageData from '@/lib/pageData';
import {
  formatDistance,
  formatDuration,
  formatHits,
  formatNumber,
  formatSeconds,
  formatSpeed,
  matchPath,
  none,
  type MatchSeat,
  type MatchStatistics,
  type Point,
} from '@/lib/stats';
import { readAccess } from '@/lib/session';
import { useSignedIn } from '@/lib/signedIn';
import { writtenName } from '@/lib/serverWords';
import { t, type TextKey } from '@/lib/text';
import { colorOfPlace, Goals, Lives } from './Four';
import styles from './styles.module.css';

/** The winner is always green and the loser red, wherever they sat. */
const colorOf = (player: MatchSeat) => (player.is_winner ? chartColors.win : chartColors.loss);

export default function Match({ id }: { id: string }) {
  const { data: match, status, failed } = usePageData<MatchStatistics>(matchPath(id));

  if (failed)
    return <ErrorScreen code={errorFor(status)} message={status === 404 ? t('stats.match.notFound') : undefined} />;
  if (!match) return <Loader size="page" label={t('stats.match.loading')} />;

  const { points, placing, head_to_head: duels } = match;
  const isFour = match.game === 'four' && placing !== null;
  const goals = match.goals ?? [];
  const placeOf = (player: MatchSeat) => (placing?.indexOf(player.seat) ?? 0) + 1;
  const named = match.players.map((player) => ({ ...player, name: writtenName(player.name) }));
  const players = isFour ? named.sort((one, other) => placeOf(one) - placeOf(other)) : named;
  const kind = [
    isFour && t('four.record.kind'),
    match.tournament
      ? `${match.tournament.name}, ${t(`stats.round.${match.tournament.round}` as TextKey)}`
      : t(`stats.mode.${match.mode}` as TextKey),
    match.level && t(`stats.level.${match.level}` as TextKey),
    match.arena && arenaText(match.arena).name,
    match.style && styleText(match.style).name,
  ].filter(Boolean);

  return (
    <div className="page">
      <section className={`panel gilded crowned ${styles.header}`}>
        <h1 className={styles.title}>{t('stats.match.summary')}</h1>
        <div className={`${styles.board} ${isFour ? styles.four : ''}`}>
          {players.map((player) => (
            <Player key={player.seat} player={player} place={isFour ? placeOf(player) : undefined} />
          ))}
        </div>
        <p className={styles.kind}>
          {kind.join(' · ')} · <When date={match.date} />
          {match.ended_by === 'forfeit' && ` · ${t('stats.match.forfeit')}`}
        </p>
      </section>

      <div className={styles.grid}>
        <section className={`panel ${styles.full}`}>
          <Figures
            figures={[
              { label: t('stats.match.duration'), value: formatDuration(match.seconds) },
              match.longest_rally !== null && {
                label: t('stats.match.rally'),
                value: formatHits(match.longest_rally),
              },
              match.top_ball_speed !== null && {
                label: t('stats.match.speed'),
                value: formatSpeed(match.top_ball_speed),
              },
              match.lead_changes !== null && { label: t('stats.match.leads'), value: match.lead_changes },
              match.ball_speed !== null && { label: t('stats.match.ball'), value: formatSpeed(match.ball_speed) },
              duels && { label: t('stats.match.headToHead'), value: `${duels[1]}–${duels[2]}` },
            ]}
          />
        </section>

        {points.length > 0 || goals.length > 0 ? (
          <>
            <section className={`panel ${styles.timeline}`}>
              <div className="panel-head">
                <h2 className="panel-title">{t(isFour ? 'four.record.lives' : 'stats.match.timeline')}</h2>
              </div>
              {isFour ? (
                <Lives players={players} goals={goals} gaveUp={match.gave_up ?? {}} seconds={match.seconds} />
              ) : (
                <Timeline players={players} points={points} />
              )}
            </section>
            <section className="panel">
              <div className="panel-head">
                <h2 className="panel-title">{t('stats.match.compare')}</h2>
              </div>
              <Comparison players={players} />
            </section>
            {players.map(
              (player) =>
                player.hit_zones &&
                player.conceded_zones && (
                  <section key={player.seat} className={`panel ${styles.zones}`}>
                    <Zones title={t('stats.match.hitZones', { name: player.name })} counts={player.hit_zones} />
                    <Zones
                      title={t('stats.match.conceded', { name: player.name })}
                      counts={player.conceded_zones}
                      conceded
                    />
                  </section>
                ),
            )}
            <section className={`panel ${styles.full}`}>
              <div className="panel-head">
                <h2 className="panel-title">{t(isFour ? 'four.record.goals' : 'stats.match.points')}</h2>
              </div>
              {isFour ? <Goals players={players} goals={goals} /> : <Points players={players} points={points} />}
            </section>
            <p className={`${statStyles.note} ${styles.full}`}>{t('stats.realSize')}</p>
          </>
        ) : (
          <section className={`panel ${styles.full}`}>
            <p className="empty">{t(match.ended_by === null ? 'stats.match.notRecorded' : 'stats.match.noPoints')}</p>
          </section>
        )}
      </div>
      <div className={styles.actions}>
        {isFour ? (
          <Link href="/game/four" className="button">
            {t('match.result.newMatch')}
          </Link>
        ) : (
          <Rematch players={players} />
        )}
        <Link href="/game" className="button quiet">
          {t('stats.match.playAgain')}
        </Link>
      </div>
    </div>
  );
}

/** For the two people who played. Both of them are asked again, so it also works long after the match. */
function Rematch({ players }: { players: MatchSeat[] }) {
  const router = useRouter();
  // The server doesn't write this button, because only the browser can press it
  const access = useSignedIn() ? readAccess() : null;
  const me = players.find(({ user_id: id }) => id !== null && id === Number(access?.user_id));
  const rival = players.find((player) => player !== me);
  if (!me || !rival) return null;
  if (rival.is_computer)
    return (
      <Link href="/game/Computer" className="button">
        {t('match.result.rematch')}
      </Link>
    );
  if (!rival.user_id) return null;
  return (
    <button type="button" className="button" onClick={() => challenge(rival.user_id!, router.push)}>
      {t('match.result.rematch')}
    </button>
  );
}

function Player({ player, place }: { player: MatchSeat; place?: number }) {
  return (
    <div className={`${styles.player} ${player.is_winner ? styles.winner : ''}`}>
      <Crest src={player.image_url} gold={player.is_winner} className={styles.crest} />
      <div className={styles.who}>
        <strong className="truncate">
          {player.username ? <Link href={`/profile/${player.username}`}>{player.name}</Link> : player.name}
        </strong>
        <span className={`result ${player.is_winner ? 'win' : 'loss'}`}>
          {place ? t(`four.place.${place}` as TextKey) : t(player.is_winner ? 'stats.result.win' : 'stats.result.loss')}
        </span>
      </div>
      {!place && <span className={styles.score}>{player.score}</span>}
    </div>
  );
}

function Timeline({ players, points }: { players: MatchSeat[]; points: Point[] }) {
  const options = lineOptions(true, {
    x: { type: 'linear', min: 0, ticks: { maxTicksLimit: 7, callback: (value) => formatDuration(Number(value)) } },
    y: { min: 0, suggestedMax: 7, ticks: { stepSize: 1, maxTicksLimit: 8 } },
  });
  return (
    <div className={styles.chart}>
      <LineChart
        options={{
          ...options,
          interaction: { mode: 'nearest', axis: 'x', intersect: false },
          plugins: {
            ...options.plugins,
            tooltip: {
              ...options.plugins?.tooltip,
              callbacks: {
                title: ([item]) => t('stats.match.timelineTime', { time: formatDuration(item?.parsed.x) }),
              },
            },
          },
        }}
        data={{
          datasets: players.map((player) => {
            let score = 0;
            return {
              ...lineStyle(colorOf(player)),
              label: player.name,
              tension: 0,
              stepped: 'before' as const,
              pointRadius: 0,
              data: [
                { x: 0, y: 0 },
                ...points.map((point) => ({ x: point.seconds, y: point.seat === player.seat ? ++score : score })),
              ],
            };
          }),
        }}
      />
    </div>
  );
}

function Comparison({ players }: { players: MatchSeat[] }) {
  const rows: [TextKey, (player: MatchSeat) => React.ReactNode][] = [
    ['stats.match.character', ({ character }) => character && characterText(character).name],
    ['stats.match.hitsTotal', (player) => player.hits],
    ['stats.match.winners', ({ stats }) => stats?.winners],
    ['stats.match.topSpeed', (player) => formatSpeed(player.top_ball_speed)],
    ['stats.match.longestRally', ({ stats }) => stats?.longest_rally_won],
    ['stats.match.openings', ({ stats }) => stats && `${stats.openings_missed} / ${stats.openings}`],
    ['stats.match.late', ({ stats }) => stats?.late_touches],
    ['stats.match.run', ({ stats }) => stats?.best_run],
    ['stats.match.lead', ({ stats }) => stats?.biggest_lead],
    ['stats.match.saved', ({ stats }) => stats?.match_points_saved],
    ['stats.match.attacks', (player) => player.attacks],
    ['stats.match.orbs', (player) => player.orbs],
    ['stats.match.distance', (player) => formatDistance(player.paddle_distance)],
    ['stats.match.pauses', (player) => player.pauses],
    ['stats.match.disconnects', (player) => player.disconnects],
    ['stats.match.experience', (player) => player.experience_gained],
    ['stats.match.level', (player) => player.level_after && formatNumber(player.level_after)],
  ];

  return (
    <table className={`${statStyles.table} ${styles.compare}`}>
      <thead>
        <tr>
          <td />
          {players.map((player, index) => (
            <th key={player.seat} scope="col">
              <span
                className={`${statStyles.wonBy} ${player.is_winner ? '' : statStyles.byLoser}`}
                style={players.length > 2 ? ({ '--fill': colorOfPlace(index + 1) } as React.CSSProperties) : undefined}
              >
                {player.name}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows
          // The computer has no level, and practice gives no experience
          .filter(([, read]) => players.some((player) => read(player) != null))
          .map(([label, read]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              {players.map((player) => (
                <td key={player.seat}>{read(player) ?? none}</td>
              ))}
            </tr>
          ))}
      </tbody>
    </table>
  );
}

function Points({ players, points }: { players: MatchSeat[]; points: Point[] }) {
  const longest = Math.max(...points.map((point) => point.hits), 1);
  const scores = { 1: 0, 2: 0 };
  return (
    <div className={statStyles.scroll}>
      <table className={statStyles.table}>
        <thead>
          <tr>
            <th scope="col">{t('stats.match.score')}</th>
            <th scope="col">{t('stats.match.scorer')}</th>
            <th scope="col">{t('stats.match.hits')}</th>
            <th scope="col" className={statStyles.wide}>
              {t('stats.match.length')}
            </th>
            <th scope="col" className={statStyles.wide}>
              {t('stats.match.ballSpeed')}
            </th>
          </tr>
        </thead>
        <tbody>
          {points.map((point, index) => {
            scores[point.seat] += 1;
            const scorer = players.find((player) => player.seat === point.seat);
            const fill = scorer?.is_winner ? '' : statStyles.byLoser;
            return (
              <tr key={index}>
                <td>
                  <b>
                    {scores[1]}–{scores[2]}
                  </b>
                </td>
                <td>
                  <span className={`${statStyles.wonBy} ${fill}`}>{scorer?.name}</span>
                </td>
                <td className={styles.rally}>
                  <span
                    className={`${statStyles.bar} ${fill}`}
                    style={{ '--part': `${(100 * point.hits) / longest}%` } as React.CSSProperties}
                  >
                    <b>{point.hits}</b>
                  </span>
                </td>
                <td className={statStyles.wide}>{formatSeconds(point.rally_seconds)}</td>
                <td className={statStyles.wide}>{formatSpeed(point.top_speed)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
