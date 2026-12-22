import React from 'react';
import Link from 'next/link';
import styles from './styles/NotFound.module.css';

export default function NotFound() {
  return (
    <main className={styles.page}>
      <p className={styles.code} aria-hidden>
        404
      </p>
      <h1 className="page-title">Out of bounds</h1>
      <p className={styles.message}>That page doesn’t exist, or it has moved.</p>
      <Link className="button" href="/dashboard">
        Back to home
      </Link>
    </main>
  );
}
