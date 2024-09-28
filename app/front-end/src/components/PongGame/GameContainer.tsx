import React, { useEffect, useRef } from 'react';
import { TableColors } from '@/lib/game/tableView';
import styles from './PongGame.module.css';
import createEffects from './effects';
import createTable, { Table } from './table';

interface Props {
  colors: TableColors;
  view: string;
}

/* The table of the settings page, where nobody plays. */
const GameContainer: React.FC<Props> = ({ colors, view }: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<Table | null>(null);

  useEffect(() => {
    const { current: container } = containerRef;
    if (!container) return;
    const table = createTable(container, { colors, view, from: [25, 15, 16], flightSeconds: 3 });
    const effects = createEffects(table);
    effects.update(0);
    tableRef.current = table;
    return () => {
      effects.dispose();
      table.dispose();
      tableRef.current = null;
    };
  }, []);

  useEffect(() => {
    tableRef.current?.paint(colors);
  }, [colors.table_color, colors.ball_color, colors.paddle_color]);

  const isFirstView = useRef<boolean>(true);
  useEffect(() => {
    if (!isFirstView.current) tableRef.current?.show(view);
    isFirstView.current = false;
  }, [view]);

  return <div className={styles.preview} ref={containerRef} />;
};

export default GameContainer;
