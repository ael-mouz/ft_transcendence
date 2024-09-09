import 'chart.js/auto';
import { Line } from 'react-chartjs-2';
import { chartColors, lineOptions, lineStyle } from '@/lib/chartTheme';

import { FuturePredictionsTypes } from '@/lib/StatisticsPageTypes/StatisticsPageTypes';
import styles from '@/app/statistics/styles.module.css';

function rearrangeValues({ futurePredictions }: { futurePredictions: FuturePredictionsTypes[] | string[] }) {
  const dataArray: number[] = [];
  const labelArray: string[] = [];

  if (Array.isArray(futurePredictions)) {
    futurePredictions.map((value) => {
      if (typeof value !== 'string') {
        dataArray.push(value.predicted_score);
        labelArray.push(value.date);
      }
    });
  }

  return { dataArray, labelArray };
}

function FuturePredictionGraph(futurePredictions: { futurePredictions: FuturePredictionsTypes[] | string[] }) {
  const { dataArray, labelArray } = rearrangeValues(futurePredictions);

  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">Predicted score, next matches</h2>
      </div>
      {dataArray.length > 0 ? (
        <div className={styles.chart}>
          <Line
            options={lineOptions()}
            data={{
              labels: labelArray,
              datasets: [{ label: 'Predicted score', data: dataArray, ...lineStyle(chartColors.win) }],
            }}
          />
        </div>
      ) : (
        <p className="empty">Play a few more matches to get a prediction.</p>
      )}
    </section>
  );
}

export { FuturePredictionGraph };
