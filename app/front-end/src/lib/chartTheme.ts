import type { ChartOptions } from 'chart.js';

/** Colors checked for contrast and color-blind separation on the panel surface. */
export const chartColors = {
  win: '#17a79f',
  loss: '#ff4655',
  text: '#9fb0c3',
  grid: '#22324a',
  surface: '#0d1523',
};

export const chartFont = { family: 'Archivo, system-ui, sans-serif', size: 12 };

const tooltip = {
  backgroundColor: '#1f2d45',
  titleColor: '#f3efe4',
  bodyColor: '#f3efe4',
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
