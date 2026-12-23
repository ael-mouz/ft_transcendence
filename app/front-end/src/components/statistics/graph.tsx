import LineChart from '@/components/LineChart/LineChart';
import { chartColors, lineOptions, lineStyle } from '@/lib/chartTheme';

import { PredictionsData } from '@/lib/StatisticsPageTypes/StatisticsPageTypes';
import Loader from '@/components/Loader/Loader';
import styles from '@/app/(app)/statistics/styles.module.css';
import { t } from '@/lib/text';

interface Props {
  futurePredictions: NonNullable<PredictionsData['future_predictions']>;
  isLoading: boolean;
}

function rearrangeValues(futurePredictions: Props['futurePredictions']) {
  const dataArray: number[] = [];
  const labelArray: string[] = [];

  if (Array.isArray(futurePredictions)) {
    futurePredictions.map((value) => {
      dataArray.push(value.predicted_score);
      labelArray.push(value.date);
    });
  }

  return { dataArray, labelArray };
}

function FuturePredictionGraph({ futurePredictions, isLoading }: Props) {
  const { dataArray, labelArray } = rearrangeValues(futurePredictions);

  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">{t('prediction.title')}</h2>
      </div>
      {isLoading ? (
        <Loader label={t('prediction.loading')} />
      ) : dataArray.length > 0 ? (
        <div className={styles.chart}>
          <LineChart
            options={lineOptions()}
            data={{
              labels: labelArray,
              datasets: [{ label: t('prediction.title'), data: dataArray, ...lineStyle(chartColors.win) }],
            }}
          />
        </div>
      ) : (
        <p className="empty">{t('prediction.empty')}</p>
      )}
    </section>
  );
}

export { FuturePredictionGraph };
