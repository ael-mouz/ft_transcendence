import * as THREE from 'three';
import { TableColors, createTableCamera, paint, seenColors } from '@/lib/game/tableView';
import { ArenaId, lookOf } from '@/lib/game/arsenal';
import createRenderer from '@/lib/game/renderer';
import Ball from './Ball';
import Boundary from './Boundary';
import Paddle from './Paddle';
import createScenery from './scenery';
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
  arena?: ArenaId;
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
  { colors: chosenColors, view, from, flightSeconds, arena = 'court', onFrame }: Options,
): Table {
  const colors = seenColors(chosenColors);
  const scene = new THREE.Scene();
  const scenery = createScenery(scene, arena);
  // Only the court has the player's own table color
  const look = lookOf(arena);
  const tableColor = look.table ?? colors.table_color;

  const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.set(...from);

  const renderer = createRenderer(container);
  renderer.setSize(container.clientWidth, container.clientHeight);

  const tableCamera = createTableCamera(camera, renderer.domElement, view);
  tableCamera.show(view, flightSeconds);

  const surface = new Surface(10, 5, 1, 1, hex(tableColor));
  const walls = [2.6, -2.6].map((z) => new Wall(10, 0.5, 0.1, hex(tableColor), [0, 0.2, z]));
  const boundaries = lines.map(
    ([width, depth, position]) =>
      new Boundary(width, 0.02, depth, position, hex(look.table ? look.glow : colors.paddle_color)),
  );
  const ball = new Ball(0.1, colors.ball_color);
  const left = new Paddle(-4.8, colors.paddle_color);
  const right = new Paddle(4.8, colors.paddle_color);
  [surface, ...walls, ...boundaries, ball, left, right].forEach(({ mesh }) => scene.add(mesh));

  const sun = new THREE.DirectionalLight(look.light, 2);
  sun.position.set(0, 10, 0);
  scene.add(sun);

  const resize = () => {
    if (!container.clientWidth || !container.clientHeight) return;
    tableCamera.resize(container.clientWidth / container.clientHeight);
    renderer.setSize(container.clientWidth, container.clientHeight);
  };
  // Turning a phone changes the layout around the table too, not only the window
  const observer = new ResizeObserver(resize);
  observer.observe(container);

  let frame = 0;
  let last = performance.now();
  const animate = () => {
    frame = requestAnimationFrame(animate);
    const now = performance.now();
    scenery.update((now - last) / 1000);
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
    paint: (chosen) => {
      const next = seenColors(chosen);
      if (!look.table) {
        paint([surface.mesh, ...walls.map(({ mesh }) => mesh)], next.table_color);
        paint(
          boundaries.map(({ mesh }) => mesh),
          next.paddle_color,
        );
      }
      paint([ball.mesh], next.ball_color);
      paint([left.mesh, right.mesh], next.paddle_color);
    },
    show: tableCamera.show,
    dispose: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      tableCamera.dispose();
      scenery.dispose();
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
