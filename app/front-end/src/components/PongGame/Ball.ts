import * as THREE from 'three';

export default class Ball {
  mesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;

  constructor(radius: number, color: string) {
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 46, 46), new THREE.MeshStandardMaterial({ color }));
    this.mesh.position.y = radius;
  }

  moveTo(x: number, z: number) {
    this.mesh.position.x = x;
    this.mesh.position.z = z;
  }
}
