import * as THREE from 'three';
import { playSound } from '@/lib/sound';
import type { Table } from './table';

/** Something that happened in the match, as this player sees the table: their paddle is on the right. */
export type TableEvent =
  | { type: 'hit'; x: number; z: number; side: 'left' | 'right'; rally: number }
  | { type: 'wall'; x: number; z: number }
  | { type: 'score'; x: number; z: number; side: 'left' | 'right' }
  | { type: 'serve' };

export interface TableEffects {
  /** Called when the ball on the screen reaches the moment of the event. */
  play: (event: TableEvent) => void;
  /** Called before every picture. */
  update: (seconds: number) => void;
  dispose: () => void;
}

const LIGHT = 0.6;
const FLASH = 4;
/* The sound of a hit rises with the rally, by a third at most. */
const RISE = 1 / 3;
const LONG_RALLY = 16;

/* Everything that makes the match feel alive, apart from the table itself: trails, sparks, shakes and sounds belong
   here. A light follows the ball, and flashes when a paddle hits it. "shared" is for a match between two people at this
   keyboard. */
export default function createEffects({ scene, ball }: Table, shared = false): TableEffects {
  const light = new THREE.PointLight(0xffffff, LIGHT);
  scene.add(light);

  return {
    play: (event) => {
      if (event.type === 'hit') {
        light.intensity = FLASH;
        playSound('hit', 1 + RISE * Math.min(event.rally / LONG_RALLY, 1));
      } else if (event.type === 'score') {
        // Two people at one keyboard both hear the sound of a point won
        playSound(shared || event.side === 'right' ? 'score' : 'conceded');
      } else playSound(event.type);
    },
    update: (seconds) => {
      light.position.copy(ball.mesh.position).y += 0.1;
      light.intensity = LIGHT + (light.intensity - LIGHT) * Math.exp(-8 * seconds);
    },
    dispose: () => {
      scene.remove(light);
      light.dispose();
    },
  };
}
