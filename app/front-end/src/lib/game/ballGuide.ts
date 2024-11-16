import { getPreferences } from '@/lib/preferences';
import { playSound } from '@/lib/sound';

/** Where things are for the player who listens. Their own side is where x is positive. */
export interface Moment {
  ball: { x: number; z: number };
  /** Above 0 while the ball comes closer. */
  speed: number;
  paddle: { z: number; length: number };
  /** How far from the middle the paddle stands. */
  reach: number;
}

const NEAR_MS = 90;
const FAR_MS = 340;
/* In line a little before the edge of the paddle, so that a small mistake still hits. */
const SAFE_PART = 0.7;

/**
 * What to hear at a moment, or null for silence. The side is that of the arrow key to press, and 0 once the paddle is in
 * line with the ball. The tones follow each other faster as the ball comes closer.
 */
export function cueOf({ ball, speed, paddle, reach }: Moment) {
  if (speed <= 0 || ball.x > reach) return null;
  // The left arrow moves the paddle to where z is larger
  const away = ball.z - paddle.z;
  const isInLine = Math.abs(away) <= (paddle.length / 2) * SAFE_PART;
  const distance = Math.min(1, (reach - ball.x) / (2 * reach));
  return {
    side: isInLine ? 0 : -Math.sign(away) * Math.min(1, 0.6 + Math.abs(away) / 4),
    isInLine,
    waitMs: NEAR_MS + (FAR_MS - NEAR_MS) * distance,
  };
}

/** Lets a player follow the ball by ear, when they turned that on in the settings. Call it before every picture. */
export default function createBallGuide() {
  let last = -Infinity;
  return (now: number, moment: Moment) => {
    if (!getPreferences().ballGuide) return;
    const cue = cueOf(moment);
    if (!cue || now - last < cue.waitMs) return;
    last = now;
    playSound(cue.isInLine ? 'guideHold' : 'guideMove', 1, cue.side);
  };
}
