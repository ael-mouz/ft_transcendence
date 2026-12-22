import { Suspense } from 'react';
import Loader from '@/components/Loader/Loader';
import { t } from '@/lib/text';
import Statistics from './Statistics';

/** Your statistics, or those of the player in "?player=". */
export default function StatisticsPage() {
  return (
    <Suspense fallback={<Loader size="page" label={t('stats.page.loading')} />}>
      <Statistics />
    </Suspense>
  );
}
