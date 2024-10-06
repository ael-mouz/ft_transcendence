import * as THREE from 'three';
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

/* Everything that makes the match feel alive, apart from the table itself: trails, sparks, shakes and sounds belong
   here. For now a light follows the ball, and flashes when a paddle hits it. */
export default function createEffects({ scene, ball }: Table): TableEffects {
  const light = new THREE.PointLight(0xffffff, LIGHT);
  scene.add(light);

  return {
    play: ({ type }) => {
      if (type === 'hit') light.intensity = FLASH;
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
