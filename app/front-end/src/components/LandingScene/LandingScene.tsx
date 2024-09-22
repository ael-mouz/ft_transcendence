'use client';

import dynamic from 'next/dynamic';

/** The 3D scene. The words and the buttons are there before it, because it needs a large library. */
const LandingScene = dynamic(() => import('./Scene'), { ssr: false });

export default LandingScene;
