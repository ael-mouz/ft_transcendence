import Link from 'next/link';
import Avatar from '@/components/Avatar/Avatar';
import Figures from '@/components/stats/Figures';
import statStyles from '@/components/stats/stats.module.css';
import { formatDay, formatShare, type PlayerStatistics } from '@/lib/stats';
import { useTimeZone } from '@/lib/timeZone';
import { t } from '@/lib/text';
import styles from './styles.module.css';

const roles = ['rival', 'favourite', 'nemesis'] as const;

export default function Opponents({ data: { opponents, rivals } }: { data: PlayerStatistics }) {
  const timeZone = useTimeZone();
  if (opponents.length === 0)
    return (
      <section className="panel">
        <p className="empty">{t('stats.opponents.empty')}</p>
      </section>
    );

  return (
    <div className={styles.column}>
      <section className="panel">
        <Figures
          figures={roles.map(
            (role) =>
              rivals[role] !== null && {
                label: t(`stats.opponents.${role}`),
                value: <Link href={`/profile/${rivals[role]}`}>{rivals[role]}</Link>,
                note: t(`stats.opponents.${role}Note`),
              },
          )}
        />
      </section>
      <section className="panel">
        <table className={statStyles.table}>
          <thead>
            <tr>
              <th scope="col">{t('stats.opponents.opponent')}</th>
              <th scope="col">{t('stats.opponents.record')}</th>
              <th scope="col">{t('stats.opponents.rate')}</th>
              <th scope="col" className={statStyles.wide}>
                {t('stats.opponents.points')}
              </th>
              <th scope="col" className={statStyles.wide}>
                {t('stats.opponents.last')}
              </th>
            </tr>
          </thead>
          <tbody>
            {opponents.map((opponent) => (
              <tr key={opponent.username}>
                <td>
                  <Link href={`/profile/${opponent.username}`} className={statStyles.player}>
                    <Avatar src={opponent.image_url} />
                    <span className="truncate">{opponent.username}</span>
                  </Link>
                </td>
                <td>
                  {opponent.wins}–{opponent.losses}
                </td>
                <td>{formatShare(opponent.win_rate)}</td>
                <td className={statStyles.wide}>
                  {opponent.points_for}–{opponent.points_against}
                </td>
                <td className={`${statStyles.wide} ${statStyles.quiet}`}>
                  {formatDay(opponent.last_played, timeZone)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
