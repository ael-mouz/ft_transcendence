import type { ChartOptions } from 'chart.js';
import { motionIsReduced } from './preferences';

/** Colors checked for contrast and color-blind separation on the panel surface. */
export const chartColors = {
  win: '#27b299',
  loss: '#ff4755',
  text: '#a9a8bd',
  grid: '#2f3449',
  surface: '#161625',
};

export const chartFont = { family: 'Tektur, system-ui, sans-serif', size: 12 };

const tooltip = {
  backgroundColor: '#2c3143',
  titleColor: '#ffebeb',
  bodyColor: '#ffebeb',
  padding: 10,
  cornerRadius: 0,
  boxPadding: 4,
  titleFont: chartFont,
  bodyFont: chartFont,
};

/** Shared look for the line charts: quiet axes, hover anywhere on the plot. */
export function lineOptions(legend = false): ChartOptions<'line'> {
  const ticks = { color: chartColors.text, font: chartFont };
  return {
    responsive: true,
    maintainAspectRatio: false,
    ...(motionIsReduced() && { animation: false }),
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: legend,
        align: 'end',
        labels: { color: chartColors.text, font: chartFont, usePointStyle: true, boxHeight: 7 },
      },
      title: { display: false },
      tooltip,
    },
    scales: {
      x: { grid: { display: false }, border: { color: chartColors.grid }, ticks },
      y: { grid: { color: chartColors.grid }, border: { display: false }, ticks: { ...ticks, maxTicksLimit: 5 } },
    },
  };
}

export function lineStyle(color: string) {
  return {
    borderColor: color,
    backgroundColor: color,
    borderWidth: 2,
    pointRadius: 4,
    pointHoverRadius: 6,
    pointBorderColor: chartColors.surface,
    pointBorderWidth: 2,
    tension: 0.25,
  };
}
