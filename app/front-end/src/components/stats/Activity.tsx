import { currentLocale, t } from '@/lib/text';
import type { PlayerStatistics } from '@/lib/stats';
import styles from './stats.module.css';

const day = 86_400_000;
// The first of January 2024 was a Monday
const weekday = (index: number) =>
  new Date(Date.UTC(2024, 0, 1 + index)).toLocaleDateString(currentLocale(), { weekday: 'short', timeZone: 'UTC' });
const blocks = [0, 3, 6, 9, 12, 15, 18, 21];

/** From 0, for nothing, to 4, for the busiest. */
const step = (count: number, most: number) => (count ? Math.ceil((4 * count) / most) : 0);

export default function Activity({ activity }: { activity: PlayerStatistics['activity'] }) {
  const first = Date.parse(activity.from);
  const days = Array.from({ length: Math.round((Date.parse(activity.to) - first) / day) + 1 }, (_, index) => {
    const date = new Date(first + index * day);
    return { date, count: activity.days[date.toISOString().slice(0, 10)] ?? 0 };
  });
  const busiestDay = Math.max(...days.map(({ count }) => count), 4);
  const total = days.reduce((sum, { count }) => sum + count, 0);
  const active = days.filter(({ count }) => count > 0).length;
  const busiestBlock = Math.max(...activity.week.flat(), 4);

  return (
    <>
      <h3 className={styles.subtitle}>{t('stats.page.calendar')}</h3>
      <div className={styles.scroll}>
        <div
          className={styles.calendar}
          role="img"
          aria-label={t('access.chart.calendar', { count: total, days: active })}
        >
          {days.map(({ date, count }, index) => (
            <span
              key={index}
              className={styles.cell}
              data-step={step(count, busiestDay)}
              // Monday comes first, in the top row
              style={index === 0 ? { gridRowStart: ((date.getUTCDay() + 6) % 7) + 1 } : undefined}
              title={t('stats.page.activityDay', {
                day: date.toLocaleDateString(currentLocale(), { dateStyle: 'medium', timeZone: 'UTC' }),
                count,
              })}
            />
          ))}
        </div>
      </div>
      <p className={styles.key} aria-hidden>
        {t('stats.page.less')}
        {[0, 1, 2, 3, 4].map((value) => (
          <span key={value} className={styles.cell} data-step={value} />
        ))}
        {t('stats.page.more')}
      </p>

      <h3 className={styles.subtitle} style={{ marginTop: 28 }}>
        {t('stats.page.week')}
      </h3>
      <table className={styles.week}>
        <thead>
          <tr>
            <td />
            {blocks.map((hour) => (
              <th key={hour} scope="col">
                {t('unit.hour', { hour })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {activity.week.map((counts, index) => (
            <tr key={index}>
              <th scope="row">{weekday(index)}</th>
              {counts.map((count, block) => (
                <td key={block} className={styles.cell} data-step={step(count, busiestBlock)}>
                  {count || ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
