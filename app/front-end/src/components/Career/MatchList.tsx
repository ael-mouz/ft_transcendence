import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-toastify';
import Avatar from '@/components/Avatar/Avatar';
import Loader from '@/components/Loader/Loader';
import Change from '@/components/Trails/Change';
import When from '@/components/When/When';
import Figures from '@/components/stats/Figures';
import api from '@/lib/api';
import { CareerMatch, CareerMatches, careerPath, games, matchModes, results } from '@/lib/career';
import { arenaText } from '@/lib/game/arsenal';
import { characterOf } from '@/lib/game/characters';
import usePageData from '@/lib/pageData';
import { formatDuration, formatMoment, formatNumber, formatShare } from '@/lib/stats';
import { useTimeZone } from '@/lib/timeZone';
import { writtenName } from '@/lib/serverWords';
import { t, TextKey } from '@/lib/text';
import styles from './MatchList.module.css';

const filters = [
  { name: 'game', options: games },
  { name: 'mode', options: matchModes },
  { name: 'result', options: results },
] as const;

type Filters = Record<(typeof filters)[number]['name'], string>;

/** Every match of a player, in every game. Without a name, those of the player who is signed in. */
export default function MatchList({ player }: { player: string | null }) {
  const [chosen, setChosen] = useState<Filters>({ game: '', mode: '', result: '' });
  const query = new URLSearchParams(Object.entries(chosen).filter(([, value]) => value)).toString();
  const path = careerPath(player, `/matches${query && `?${query}`}`);
  const { data, failed } = usePageData<CareerMatches>(path);

  return (
    <>
      <div className={styles.head}>
        <div className={styles.filters}>
          {filters.map(({ name, options }) => (
            <label key={name} className="field">
              <span>{t(`career.${name}.label`)}</span>
              <select
                className="text-input"
                value={chosen[name]}
                onChange={(event) => setChosen({ ...chosen, [name]: event.target.value })}
              >
                <option value="">{t(`career.${name}.all`)}</option>
                {options.map((option) => (
                  <option key={option} value={option}>
                    {t(`career.${name}.${option}` as TextKey)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {data?.totals && data.totals.played > 0 && (
          <div className={styles.totals}>
            <Figures
              figures={[
                { label: t('career.totals.played'), value: formatNumber(data.totals.played) },
                { label: t('career.totals.wins'), value: formatNumber(data.totals.wins) },
                {
                  label: t('career.totals.rate'),
                  value: formatShare(Math.round((data.totals.wins / data.totals.played) * 100)),
                },
                { label: t('career.totals.time'), value: formatDuration(data.totals.seconds) },
              ]}
            />
          </div>
        )}
      </div>
      {failed ? (
        <p className="empty">{t('career.loadFailed')}</p>
      ) : !data ? (
        <Loader />
      ) : data.matches.length === 0 ? (
        <p className="empty">{t(query ? 'career.emptyFilter' : 'career.empty')}</p>
      ) : (
        <Rows key={path} path={path} first={data} />
      )}
    </>
  );
}

function Rows({ path, first }: { path: string; first: CareerMatches }) {
  const [older, setOlder] = useState<CareerMatch[]>([]);
  const [next, setNext] = useState(first.next);
  const [isLoading, setIsLoading] = useState(false);

  // A newer answer starts the list over, or a match could be missing between the two parts
  useEffect(() => {
    setOlder([]);
    setNext(first.next);
  }, [first]);

  const showOlder = async () => {
    setIsLoading(true);
    const { ok, data } = await api<CareerMatches>(`${path}${path.includes('?') ? '&' : '?'}before=${next}`);
    setIsLoading(false);
    if (!ok || !data) return void toast.error(t('career.loadFailed'));
    setOlder((known) => [...known, ...data.matches]);
    setNext(data.next);
  };

  return (
    <>
      <ol className={styles.list}>
        {[...first.matches, ...older].map((match) => (
          <Row key={match.match_id} match={match} />
        ))}
      </ol>
      {next !== null && (
        <button type="button" className={`button quiet ${styles.older}`} disabled={isLoading} onClick={showOlder}>
          {t('career.older')}
        </button>
      )}
    </>
  );
}

const covers = { pong: 'online', four: 'four', trails: 'trails' };

function Row({ match }: { match: CareerMatch }) {
  const { game, mode, won, others, place, rating, experience, tournament } = match;
  const character = characterOf(match.character);
  const date = formatMoment(match.date, useTimeZone(), 'medium');
  const kind = [
    t(`career.game.${game}`),
    tournament ? tournament.name : t(`career.mode.${mode}`),
    tournament && t(`stats.round.${tournament.round}` as TextKey),
    match.level && t(`stats.level.${match.level}`),
  ].filter(Boolean);
  const facts = [
    match.arena && arenaText(match.arena).name,
    match.seconds != null && formatDuration(match.seconds),
    match.ended_by === 'forfeit' && t('career.forfeit'),
  ].filter(Boolean);

  return (
    <li className={`${styles.row} ${won ? styles.won : styles.lost}`}>
      <img
        className={styles.portrait}
        src={character?.image ?? `/assets/images/art/${covers[game]}.jpg`}
        alt={character?.name ?? ''}
      />
      <div className={styles.result}>
        <Link
          href={game === 'trails' ? `/game/trails/match/${match.match_id}` : `/match/${match.match_id}`}
          className={styles.open}
          aria-label={`${t(won ? 'career.victory' : 'career.defeat')}. ${t('career.open', { date })}`}
        >
          {t(won ? 'career.victory' : 'career.defeat')}
        </Link>
        <span>{kind.join(', ')}</span>
      </div>
      <strong className={styles.score}>
        {place ? t('trails.history.place', { place, count: others.length + 1 }) : `${match.score}–${others[0]?.score}`}
      </strong>
      <ul className={styles.others} aria-label={t('career.against')}>
        {others.map((other, index) => {
          const name = (
            <>
              <Avatar src={other.image_url} width={24} height={24} />
              <span className="truncate">{writtenName(other.name) || t('career.deleted')}</span>
            </>
          );
          return (
            <li key={index}>
              {other.username ? (
                <Link href={`/profile/${encodeURIComponent(other.username)}`}>{name}</Link>
              ) : (
                <span>{name}</span>
              )}
            </li>
          );
        })}
      </ul>
      <div className={styles.gain}>
        {rating && (
          <span>
            <Change before={rating[0]} after={rating[1]} />
          </span>
        )}
        {!rating && !!experience && (
          <span className="honor">{t('career.experience', { count: formatNumber(experience) })}</span>
        )}
      </div>
      <div className={styles.when}>
        <When date={match.date} length="medium" />
        <span>{facts.join(', ')}</span>
      </div>
    </li>
  );
}
