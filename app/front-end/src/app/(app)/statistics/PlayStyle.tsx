import Figures from '@/components/stats/Figures';
import Zones from '@/components/stats/Zones';
import statStyles from '@/components/stats/stats.module.css';
import {
  formatDistance,
  formatHits,
  formatNumber,
  formatSeconds,
  formatShare,
  formatSpeed,
  type PlayerStatistics,
} from '@/lib/stats';
import { t } from '@/lib/text';
import styles from './styles.module.css';

export default function PlayStyle({ data, mine }: { data: PlayerStatistics; mine: boolean }) {
  const { play, pressure, averages } = data;
  if (!play || !pressure)
    return (
      <section className="panel">
        <p className="empty">{t('stats.notRecorded')}</p>
      </section>
    );

  const average = (value: string) => t('stats.style.average', { value });
  const outOf = (part: number, whole: number) => t('stats.style.outOf', { part, whole });

  return (
    <div className={styles.grid}>
      <section className={`panel ${styles.full}`}>
        <div className="panel-head">
          <h2 className="panel-title">{t('stats.style.attack')}</h2>
        </div>
        <Figures
          figures={[
            {
              label: t('stats.style.topSpeed'),
              value: formatSpeed(play.average_top_speed),
              note: average(formatSpeed(averages.average_top_speed)),
            },
            {
              label: t('stats.style.hitsPerMatch'),
              value: formatNumber(play.hits_per_match),
              note: average(formatNumber(averages.hits_per_match)),
            },
            {
              label: t('stats.style.rally'),
              value: formatHits(play.average_rally),
              note: average(formatHits(averages.average_rally)),
            },
            { label: t('stats.style.rallyTime'), value: formatSeconds(play.average_rally_seconds) },
            {
              label: t('stats.style.distance'),
              value: formatDistance(play.distance_per_match),
              note: average(formatDistance(averages.distance_per_match)),
            },
            {
              label: t('stats.style.returned'),
              value: formatShare(play.openings_returned_rate),
              note: average(formatShare(averages.openings_returned_rate)),
            },
            {
              label: t(mine ? 'stats.style.winners' : 'stats.style.winnersOf'),
              value: formatShare(play.winners_rate),
              note: average(formatShare(averages.winners_rate)),
            },
            play.long_rallies > 0 && {
              label: t('stats.style.longRallies'),
              value: formatShare(play.long_rallies_won_rate),
              note: t('stats.style.longRalliesNote'),
            },
            {
              label: t('stats.style.late'),
              value: play.late_touches,
              note: t('stats.style.lateNote'),
            },
          ]}
        />
        <p className={`${statStyles.note} ${styles.footnote}`}>{t('stats.realSize')}</p>
      </section>

      {play.hit_zones && (
        <section className="panel">
          <Zones title={t('stats.style.hitZones')} counts={play.hit_zones} />
        </section>
      )}
      {play.conceded_zones && (
        <section className="panel">
          <Zones title={t('stats.style.concededZones')} counts={play.conceded_zones} conceded />
        </section>
      )}

      <section className={`panel ${styles.full}`}>
        <div className="panel-head">
          <h2 className="panel-title">{t('stats.style.pressure')}</h2>
        </div>
        <Figures
          figures={[
            { label: t('stats.style.comebacks'), value: outOf(pressure.comebacks, pressure.behind) },
            { label: t('stats.style.leads'), value: outOf(pressure.leads_kept, pressure.ahead) },
            { label: t('stats.style.first'), value: formatShare(pressure.scored_first_win_rate) },
            { label: t('stats.style.second'), value: formatShare(pressure.conceded_first_win_rate) },
            pressure.match_points_won > 0 && {
              label: t('stats.style.matchPoints'),
              value: formatNumber(pressure.match_points / pressure.match_points_won),
            },
            { label: t('stats.style.matchPointsSaved'), value: pressure.match_points_saved },
            { label: t('stats.record.best_run'), value: pressure.best_run },
            { label: t('stats.style.discipline'), value: `${play.pauses} / ${play.disconnects}` },
          ]}
        />
      </section>
    </div>
  );
}
