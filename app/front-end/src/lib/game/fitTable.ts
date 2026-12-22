import * as THREE from 'three';

/** How far the table reaches from its middle, with its walls. */
export type Reach = [x: number, z: number];
const pongTable: Reach = [5.1, 2.7];

/* Vertical field of view that shows the whole table from a position, on any screen shape. */
export default function fitTable(position: THREE.Vector3, aspect: number, [reachX, reachZ] = pongTable, margin = 1.25) {
  const corners = [-reachX, reachX].flatMap((x) => [-reachZ, reachZ].map((z) => new THREE.Vector3(x, 0, z)));
  const camera = new THREE.PerspectiveCamera();
  camera.position.copy(position);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const slopes = corners.map((corner) => {
    const { x, y, z } = corner.applyMatrix4(camera.matrixWorldInverse);
    return Math.max(Math.abs(y), Math.abs(x) / aspect) / -z;
  });
  return THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(...slopes) * margin));
}
