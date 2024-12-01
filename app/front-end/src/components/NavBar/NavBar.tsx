'use client';
import { useState } from 'react';
import styles from './NavBar.module.css';

interface Props<Tab extends string> {
  /** The first one is open at the start. */
  tabs: readonly Tab[];
  /** The words on a tab. */
  label: (tab: Tab) => string;
  onChange: (tab: Tab) => void;
}

export default function NavBar<Tab extends string>({ tabs, label, onChange }: Props<Tab>) {
  const [current, setCurrent] = useState<Tab>(tabs[0]);

  return (
    <nav className={styles.tabs}>
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          aria-pressed={tab === current}
          onClick={() => {
            onChange(tab);
            setCurrent(tab);
          }}
        >
          {label(tab)}
        </button>
      ))}
    </nav>
  );
}
