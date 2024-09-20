'use client';

import type { ChartData, ChartOptions } from 'chart.js';
import dynamic from 'next/dynamic';

/** The chart library arrives after the page, so the rest never waits for it. */
const LineChart = dynamic<{ options: ChartOptions<'line'>; data: ChartData<'line'> }>(() => import('./Chart'), {
  ssr: false,
});

export default LineChart;
