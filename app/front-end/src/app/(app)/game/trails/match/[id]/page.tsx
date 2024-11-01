'use client';
import Link from 'next/link';
import Crest from '@/components/Crest/Crest';
import ErrorScreen from '@/components/ErrorScreen/ErrorScreen';
import Loader from '@/components/Loader/Loader';
import { byPlace } from '@/components/Trails/History';
import Change from '@/components/Trails/Change';
import { errorFor } from '@/lib/errors';
import { arenaText, styleText } from '@/lib/game/arsenal';
import usePageData from '@/lib/pageData';
import { formatDuration, formatNumber, none } from '@/lib/stats';
import { t } from '@/lib/text';
import { riderColors } from '@/lib/trails/looks';
import type { Crash, MatchDetails, SavedPlayer } from '@/lib/trails/types';
import styles from './match.module.css';

const colorOf = ({ seat }: SavedPlayer) => ({ '--rider': riderColors[seat - 1] }) as React.CSSProperties;

export default function TrailsMatchPage({ params }: { params: { id: string } }) {
  const { data: match, status, failed } = usePageData<MatchDetails>(`trails/matches/${encodeURIComponent(params.id)}`);

  if (failed)
    return <ErrorScreen code={errorFor(status)} message={status === 404 ? t('trails.match.notFound') : undefined} />;
  if (!match) return <Loader size="page" label={t('trails.match.loading')} />;

  const players = byPlace(match.players);
  const nameOf = (seat: number | null) => players.find((player) => player.seat === seat)?.name ?? '';
  const describe = ({ seat, cause, by }: Crash) => {
    const name = nameOf(seat);
    if (cause !== 'light') return t(`trails.match.${cause}`, { name });
    return by === seat ? t('trails.match.own', { name }) : t('trails.match.light', { name, by: nameOf(by) });
  };
  const kind = [
    t(`trails.mode.${match.mode}`),
    match.level && t(`trails.level.${match.level}`),
    arenaText(match.arena).name,
    styleText(match.style).name,
    formatDuration(match.seconds),
    new Date(match.date).toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' }),
  ].filter(Boolean);
  const isRanked = players.some(({ rating }) => rating);

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">
          {t('trails.name')}: {players[0].name}
        </h1>
        <Link href="/game/trails" className="button quiet">
          {t('trails.back')}
        </Link>
      </div>
      <p className={styles.kind}>
        {kind.join(', ')}
        {match.ended_by === 'forfeit' && `. ${t('trails.match.forfeit')}.`}
      </p>

      <section className="panel">
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t('trails.end.place')}</th>
                <th scope="col">{t('trails.end.rider')}</th>
                <th scope="col">{t('trails.end.rounds')}</th>
                <th scope="col">{t('trails.end.takedowns')}</th>
                <th scope="col">{t('trails.match.distance')}</th>
                {match.style === 'arcade' && <th scope="col">{t('trails.match.orbs')}</th>}
                {isRanked && <th scope="col">{t('trails.end.rating')}</th>}
              </tr>
            </thead>
            <tbody>
              {players.map((player) => (
                <tr key={player.seat}>
                  <td className={player.is_winner ? 'honor' : undefined}>{player.place ?? none}</td>
                  <td>
                    <span className={styles.rider} style={colorOf(player)}>
                      <Crest src={player.image_url} gold={player.is_winner} className={styles.crest} />
                      {player.username ? (
                        <Link href={`/profile/${player.username}`}>{player.name}</Link>
                      ) : (
                        <span>{player.name}</span>
                      )}
                    </span>
                  </td>
                  <td>{player.score}</td>
                  <td>{formatNumber(player.takedowns)}</td>
                  <td>{formatNumber(player.distance)}</td>
                  {match.style === 'arcade' && <td>{formatNumber(player.orbs)}</td>}
                  {isRanked && (
                    <td>{player.rating ? <Change before={player.rating[0]} after={player.rating[1]} /> : none}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {match.rounds.length > 0 && (
        <section className={`panel ${styles.rounds}`}>
          <div className="panel-head">
            <h2 className="panel-title">{t('trails.match.rounds')}</h2>
          </div>
          <div className={styles.scroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{t('trails.match.round')}</th>
                  <th scope="col">{t('trails.match.winner')}</th>
                  <th scope="col">{t('trails.match.length')}</th>
                  <th scope="col">{t('trails.match.crashes')}</th>
                </tr>
              </thead>
              <tbody>
                {match.rounds.map((round, index) => {
                  const winner = players.find((player) => player.seat === round.winner);
                  return (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>
                        {winner ? (
                          <span className={styles.rider} style={colorOf(winner)}>
                            {winner.name}
                          </span>
                        ) : (
                          t('trails.match.noWinner')
                        )}
                      </td>
                      <td>{formatDuration(round.seconds)}</td>
                      <td>
                        <ol className={styles.crashes}>
                          {round.crashes.map((crash) => (
                            <li key={crash.seat}>{describe(crash)}</li>
                          ))}
                        </ol>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
