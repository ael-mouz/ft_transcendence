'use client';

import { toast } from 'react-toastify';
import { MatchRow } from './table';
import { t } from '@/lib/text';

const convertToCSV = (player: string, matches: MatchRow[]) =>
  [
    ['Player', 'Opponent', 'Score', 'Opponent score', 'Date', 'Result'],
    ...matches.map((match) => [player, match.opponent, match.score, match.opponent_score, match.date, match.result]),
  ]
    .map((row) => row.join(','))
    .join('\n');

export const ExportCSV = (player: string, data: MatchRow[], filename: string = 'data.csv') => {
  if (data.length === 0) {
    toast.info(t('dashboard.noMatches'));
    return;
  }

  const csvData = convertToCSV(player, data);
  const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
