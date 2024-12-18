'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Slab from '@/components/Slab/Slab';
import styles from '@/app/styles/LandingPage.module.css';

/** The words and the buttons are there before it, because it needs a large library. */
const ArcadeTable = dynamic(() => import('./ArcadeTable'), { ssr: false });

/** The turning arcade table on its slab. A character takes its place where 3D can't be drawn. */
export default function LandingScene() {
  const [isBroken, setIsBroken] = useState(false);

  return (
    <>
      <Slab character="lumen" className={styles.slab} isBare={!isBroken} />
      {!isBroken && <ArcadeTable onError={() => setIsBroken(true)} />}
    </>
  );
}
