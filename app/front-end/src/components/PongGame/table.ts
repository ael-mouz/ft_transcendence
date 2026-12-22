import * as THREE from 'three';
import { TableColors, createTableCamera, paint } from '@/lib/game/tableView';
import Ball from './Ball';
import Boundary from './Boundary';
import Paddle from './Paddle';
import Surface from './Surface';
import Wall from './Wall';

export interface Table {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  ball: Ball;
  left: Paddle;
  right: Paddle;
  paint: (colors: TableColors) => void;
  show: (view: string) => void;
  dispose: () => void;
}

interface Options {
  colors: TableColors;
  view: string;
  /** Where the camera flies in from. */
  from: [number, number, number];
  flightSeconds: number;
  /** Runs before every picture, with the time since the last one. */
  onFrame?: (seconds: number, now: number) => void;
}

const lines: [number, number, number[]][] = [
  [10, 0.05, [0, 0.01, -2.5]],
  [10, 0.05, [0, 0.01, 2.5]],
  [0.05, 5, [-5, 0.01, 0]],
  [0.05, 5, [5, 0.01, 0]],
  [0.05, 5, [0, 0.01, 0]],
];

const hex = (color: string) => new THREE.Color(color).getHex();

/* Draws the 3D table in a container. It knows nothing about the match: whoever creates it moves the ball and the
   paddles. What a hit or a goal looks like is in effects.ts. */
export default function createTable(
  container: HTMLElement,
  { colors, view, from, flightSeconds, onFrame }: Options,
): Table {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0d17);

  const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.set(...from);

  const renderer = new THREE.WebGLRenderer();
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const tableCamera = createTableCamera(camera, renderer.domElement, view);
  tableCamera.show(view, flightSeconds);

  const surface = new Surface(10, 5, 1, 1, hex(colors.table_color));
  const walls = [2.6, -2.6].map((z) => new Wall(10, 0.5, 0.1, hex(colors.table_color), [0, 0.2, z]));
  const boundaries = lines.map(
    ([width, depth, position]) => new Boundary(width, 0.02, depth, position, hex(colors.paddle_color)),
  );
  const ball = new Ball(0.1, colors.ball_color);
  const left = new Paddle(-4.8, colors.paddle_color);
  const right = new Paddle(4.8, colors.paddle_color);
  [surface, ...walls, ...boundaries, ball, left, right].forEach(({ mesh }) => scene.add(mesh));

  scene.add(new THREE.AmbientLight(0xffffff, 1));
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(0, 10, 0);
  scene.add(sun);

  const resize = () => {
    tableCamera.resize(container.clientWidth / container.clientHeight);
    renderer.setSize(container.clientWidth, container.clientHeight);
  };
  window.addEventListener('resize', resize);

  let frame = 0;
  let last = performance.now();
  const animate = () => {
    frame = requestAnimationFrame(animate);
    const now = performance.now();
    onFrame?.((now - last) / 1000, now);
    last = now;
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(animate);

  return {
    scene,
    camera,
    ball,
    left,
    right,
    paint: (next) => {
      paint([surface.mesh, ...walls.map(({ mesh }) => mesh)], next.table_color);
      paint([ball.mesh], next.ball_color);
      paint([left.mesh, right.mesh, ...boundaries.map(({ mesh }) => mesh)], next.paddle_color);
    },
    show: tableCamera.show,
    dispose: () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      tableCamera.dispose();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        [object.material].flat().forEach((material: THREE.Material) => material.dispose());
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
