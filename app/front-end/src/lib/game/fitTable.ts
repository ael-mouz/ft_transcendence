import * as THREE from 'three';

const corners = [-5.1, 5.1].flatMap((x) => [-2.7, 2.7].map((z) => new THREE.Vector3(x, 0, z)));

/* Vertical field of view that shows the whole table from a position, on any screen shape. */
export default function fitTable(position: THREE.Vector3, aspect: number, margin = 1.25) {
  const camera = new THREE.PerspectiveCamera();
  camera.position.copy(position);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const slopes = corners.map((corner) => {
    const { x, y, z } = corner.clone().applyMatrix4(camera.matrixWorldInverse);
    return Math.max(Math.abs(y), Math.abs(x) / aspect) / -z;
  });
  return THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(...slopes) * margin));
}
