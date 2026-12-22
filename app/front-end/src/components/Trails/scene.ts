import * as THREE from 'three';
import createScenery from '@/components/PongGame/scenery';
import { arenas, orbs as orbLooks } from '@/lib/game/arsenal';
import { motionIsReduced } from '@/lib/preferences';
import Field, { Run, toRuns } from '@/lib/trails/field';
import type { Cell, Orb, RoundMessage, Setup, StepMessage } from '@/lib/trails/types';
import { createLabel, createOrbPicture, floorTexture, glowTexture } from './textures';

interface Options {
  setup: Setup;
  /** By seat. */
  colors: Record<number, string>;
}

export interface TrailsScene {
  start: (round: RoundMessage) => void;
  step: (step: StepMessage) => void;
  /** Whether the arena stands on its end, on a narrow screen. */
  isTurned: () => boolean;
  dispose: () => void;
}

const SCALE = 0.18;
const WALL_HEIGHT = 1.1;
const TRAIL_WIDTH = 0.34;
/* Runs of one trail. A trail with more turns than this loses its oldest ones from the picture. */
const MAX_RUNS = 900;
const FADE_SECONDS = 0.45;
const SPARKS = 36;
const SPARK_SECONDS = 0.8;
const LABEL_SECONDS = 1.5;
/* Down from above, as an angle. Enough to see the walls stand, and too little for them to hide a gap. */
const TILT = 0.42;

const dummy = new THREE.Object3D();
const white = new THREE.Color('#ffffff');

interface RiderPicture {
  color: THREE.Color;
  wall: THREE.InstancedMesh;
  top: THREE.InstancedMesh;
  glow: THREE.InstancedMesh;
  head: THREE.Group;
  shield: THREE.Mesh;
  label: THREE.Sprite;
  runs: Run[];
  path: Cell[];
  isAlive: boolean;
  /** Seconds since the crash. */
  fading: number;
}

/* Draws a match. The server's steps move the riders, and this fills in the movement between them. */
export default function createScene(container: HTMLElement, { setup, colors }: Options): TrailsScene {
  const { width, height } = setup;
  const look = arenas[setup.arena];
  const reduced = motionIsReduced();
  const field = new Field(setup);
  const scene = new THREE.Scene();
  const scenery = createScenery(scene, setup.arena);
  // Everything of the game is measured in cells. The surroundings are made for the size of a Pong table.
  const world = new THREE.Group();
  world.scale.setScalar(SCALE);
  scene.add(world);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const place = ([x, y]: readonly [number, number]) => [x - width / 2 + 0.5, y - height / 2 + 0.5] as const;
  const basic = (color: THREE.ColorRepresentation, opacity = 1) =>
    new THREE.MeshBasicMaterial({ color, fog: false, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
  const box = (size: [number, number, number], position: [number, number, number], material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    world.add(mesh);
    return mesh;
  };

  /* ---- The arena ---- */

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ fog: false, map: floorTexture(look.table ?? '#14141f', look.glow, width, height) }),
  );
  floor.rotation.x = -Math.PI / 2;
  world.add(floor);

  const sides = [
    { size: [width + 1, height / 2 + 0.25], along: 'x', sign: -1 },
    { size: [width + 1, height / 2 + 0.25], along: 'x', sign: 1 },
    { size: [height, width / 2 + 0.25], along: 'z', sign: -1 },
    { size: [height, width / 2 + 0.25], along: 'z', sign: 1 },
  ] as const;
  sides.forEach(({ size: [length, distance], along, sign }) => {
    // An edge that leads to the other side is only a line on the floor
    const isOpen = setup.joined && along === 'z';
    const tall = isOpen ? 0.06 : 0.9;
    const position: [number, number, number] =
      along === 'x' ? [0, tall / 2, sign * distance] : [sign * distance, tall / 2, 0];
    const size = (thick: number, high: number): [number, number, number] =>
      along === 'x' ? [length, high, thick] : [thick, high, length];
    if (isOpen) {
      for (let z = -height / 2 + 1; z < height / 2; z += 2)
        box([0.5, 0.06, 1], [position[0], 0.03, z], basic(look.glow));
      return;
    }
    box(size(0.5, tall), position, basic(look.glow, 0.28));
    box(size(0.5, 0.08), [position[0], tall, position[2]], basic(look.glow));
  });

  if (setup.towers.length) {
    const shape = new THREE.BoxGeometry(1, 2, 1);
    const lid = new THREE.BoxGeometry(1, 0.1, 1);
    const towers = new THREE.InstancedMesh(shape, basic(look.background), setup.towers.length);
    const lids = new THREE.InstancedMesh(lid, basic(look.glow), setup.towers.length);
    setup.towers.forEach((cell, index) => {
      const [x, z] = place(cell);
      towers.setMatrixAt(index, dummy.matrix.makeTranslation(x, 1, z));
      lids.setMatrixAt(index, dummy.matrix.makeTranslation(x, 2, z));
    });
    world.add(towers, lids);
  }

  /* What has burned, and the ring that burns next */
  const fire = Array.from({ length: 4 }, () => box([1, 0.05, 1], [0, 0.02, 0], basic('#ff5a1f', 0.55)));
  const next = Array.from({ length: 4 }, () => box([1, 0.05, 1], [0, 0.02, 0], basic('#ff8a3d', 0.22)));
  const frame = (bars: THREE.Mesh[], outer: number, inner: number) => {
    const thick = inner - outer;
    bars.forEach((bar, index) => {
      bar.visible = thick > 0;
      if (!bar.visible) return;
      const sign = index % 2 ? 1 : -1;
      if (index < 2) {
        bar.scale.set(width - 2 * outer, 1, thick);
        bar.position.set(0, 0.02, sign * (height / 2 - outer - thick / 2));
      } else {
        bar.scale.set(thick, 1, height - 2 * inner);
        bar.position.set(sign * (width / 2 - outer - thick / 2), 0.02, 0);
      }
    });
  };
  const burn = (edge: number) => {
    frame(fire, 0, edge);
    frame(next, edge, setup.burns ? edge + 1 : edge);
  };
  burn(0);

  /* ---- Riders ---- */

  const glow = glowTexture();
  const createRider = (seat: number): RiderPicture => {
    const color = new THREE.Color(colors[seat]);
    const instances = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
      const mesh = new THREE.InstancedMesh(geometry, material, MAX_RUNS);
      mesh.frustumCulled = false;
      mesh.count = 0;
      world.add(mesh);
      return mesh;
    };
    const wall = instances(new THREE.BoxGeometry(1, 1, 1), basic(color, 0.5));
    const top = instances(new THREE.BoxGeometry(1, 1, 1), basic(color.clone().lerp(white, 0.35)));
    const light = instances(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        fog: false,
        color,
        map: glow,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );

    const head = new THREE.Group();
    // A flat arrow head, pointing along x
    const shape = new THREE.Shape([
      new THREE.Vector2(1.15, 0),
      new THREE.Vector2(-0.75, 0.75),
      new THREE.Vector2(-0.35, 0),
      new THREE.Vector2(-0.75, -0.75),
    ]);
    const arrow = new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false }).rotateX(-Math.PI / 2);
    head.add(new THREE.Mesh(arrow, basic(color.clone().lerp(white, 0.2))));
    const core = new THREE.Mesh(arrow, basic('#ffffff'));
    core.scale.set(0.55, 1.1, 0.55);
    head.add(core);
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        fog: false,
        color,
        map: glowTexture(true),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.position.y = 0.05;
    head.add(halo);
    const shield = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.12, 6, 28).rotateX(Math.PI / 2),
      basic(orbLooks.shield.color),
    );
    shield.position.y = 0.6;
    shield.visible = false;
    head.add(shield);
    head.position.y = WALL_HEIGHT;
    world.add(head);

    const player = setup.players.find((other) => other.seat === seat);
    const label = createLabel(player?.name ?? '', colors[seat]);
    world.add(label);
    return { color, wall, top, glow: light, head, shield, label, runs: [], path: [], isAlive: false, fading: 0 };
  };
  const riders: Record<number, RiderPicture> = {};
  setup.players.forEach(({ seat }) => {
    riders[seat] = createRider(seat);
  });

  /* The trail behind the last step, and then up to where the head is in the picture */
  const drawTrail = (rider: RiderPicture, head: readonly [number, number] | null) => {
    const strength = rider.isAlive ? 1 : Math.max(0, 1 - rider.fading / FADE_SECONDS);
    const tall = Math.max(WALL_HEIGHT * strength, 0.001);
    let count = 0;
    const draw = (x1: number, z1: number, x2: number, z2: number) => {
      if (count === MAX_RUNS) return;
      const [x, z] = [(x1 + x2) / 2, (z1 + z2) / 2];
      const [long, deep] = [Math.abs(x2 - x1), Math.abs(z2 - z1)];
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(x, tall / 2, z);
      dummy.scale.set(long + TRAIL_WIDTH, tall, deep + TRAIL_WIDTH);
      dummy.updateMatrix();
      rider.wall.setMatrixAt(count, dummy.matrix);
      dummy.position.y = tall;
      dummy.scale.y = 0.12;
      dummy.updateMatrix();
      rider.top.setMatrixAt(count, dummy.matrix);
      // The glow fades across the trail, so it lies along the run
      dummy.position.y = 0.04;
      dummy.rotation.y = deep > long ? Math.PI / 2 : 0;
      dummy.scale.set(Math.max(long, deep) + 1, 1, 3.4 * strength);
      dummy.updateMatrix();
      rider.glow.setMatrixAt(count, dummy.matrix);
      count += 1;
    };
    rider.runs.slice(-MAX_RUNS + 2).forEach(({ from, to }) => draw(...place(from), ...place(to)));
    if (head && rider.path.length) draw(...place(rider.path[0]), ...head);
    [rider.wall, rider.top, rider.glow].forEach((mesh) => {
      mesh.count = strength > 0 ? count : 0;
      mesh.instanceMatrix.needsUpdate = true;
    });
  };

  /* Where the head is, for a part of the last step from 0 to 1 */
  const along = (path: Cell[], part: number) => {
    const distance = part * (path.length - 1);
    const index = Math.min(Math.floor(distance), path.length - 1);
    const from = place(path[index]);
    const next = path[index + 1];
    // Through an open edge the head jumps
    if (!next || Math.abs(next[0] - path[index][0]) > 1) return from;
    const to = place(next);
    const rest = distance - index;
    return [from[0] + (to[0] - from[0]) * rest, from[1] + (to[1] - from[1]) * rest] as const;
  };

  /* ---- Orbs, sparks and shakes ---- */

  let orbs: { key: string; sprite: THREE.Sprite; base: THREE.Mesh }[] = [];
  const drawOrbs = (list: [number, number, Orb][]) => {
    const keys = list.map((orb) => orb.join());
    orbs = orbs.filter(({ key, sprite, base }) => {
      if (keys.includes(key)) return true;
      world.remove(sprite, base);
      sprite.material.map?.dispose();
      sprite.material.dispose();
      base.geometry.dispose();
      (base.material as THREE.Material).dispose();
      return false;
    });
    list.forEach(([x, y, kind], index) => {
      if (orbs.some(({ key }) => key === keys[index])) return;
      const [px, pz] = place([x, y]);
      const sprite = createOrbPicture(kind);
      sprite.position.set(px, 1.6, pz);
      const base = new THREE.Mesh(
        new THREE.RingGeometry(1.3, 1.55, 24).rotateX(-Math.PI / 2),
        basic(orbLooks[kind].color),
      );
      base.position.set(px, 0.05, pz);
      world.add(sprite, base);
      orbs.push({ key: keys[index], sprite, base });
    });
  };

  let sparks: { points: THREE.Points; speeds: Float32Array; age: number }[] = [];
  const burst = (cell: Cell, color: THREE.Color) => {
    const [x, z] = place(cell);
    const positions = new Float32Array(SPARKS * 3);
    const speeds = new Float32Array(SPARKS * 3);
    for (let i = 0; i < SPARKS; i++) {
      positions.set([x, 0.8, z], i * 3);
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 11;
      speeds.set([Math.cos(angle) * speed, 2 + Math.random() * 9, Math.sin(angle) * speed], i * 3);
    }
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: color.clone().lerp(white, 0.3),
      size: 0.55 * SCALE,
      transparent: true,
      fog: false,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    world.add(points);
    sparks.push({ points, speeds, age: 0 });
  };
  const moveSparks = (seconds: number) => {
    sparks = sparks.filter((spark) => {
      const { points, speeds } = spark;
      spark.age += seconds;
      if (spark.age > SPARK_SECONDS) {
        world.remove(points);
        points.geometry.dispose();
        (points.material as THREE.Material).dispose();
        return false;
      }
      const position = points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const values = position.array as Float32Array;
      for (let i = 0; i < values.length; i++) {
        if (i % 3 === 1) speeds[i] -= 26 * seconds;
        values[i] += speeds[i] * seconds;
        if (i % 3 === 1) values[i] = Math.max(values[i], 0.1);
      }
      position.needsUpdate = true;
      (points.material as THREE.PointsMaterial).opacity = 1 - spark.age / SPARK_SECONDS;
      return true;
    });
  };

  /* ---- The camera ---- */

  let turned = false;
  let shake = 0;
  const home = new THREE.Vector3();
  const corners = [-1, 1].flatMap((x) =>
    [-1, 1].map((z) => new THREE.Vector3((x * (width + 2) * SCALE) / 2, 0, (z * (height + 2) * SCALE) / 2)),
  );
  const fit = () => {
    const { clientWidth, clientHeight } = container;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    turned = camera.aspect < 1;
    // Turned, the left end of the arena is at the bottom of the screen
    const away = turned ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, 0, 1);
    const from = away.multiplyScalar(Math.sin(TILT)).setY(Math.cos(TILT));
    camera.up.copy(turned ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, -1));
    // As close as possible, with every corner in the picture
    let [near, far] = [2, 90];
    for (let i = 0; i < 14; i++) {
      const distance = (near + far) / 2;
      camera.position.copy(from).multiplyScalar(distance);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      const fits = corners.every((corner) => {
        const { x, y } = corner.clone().project(camera);
        return Math.abs(x) < 0.99 && Math.abs(y) < 0.97;
      });
      if (fits) far = distance;
      else near = distance;
    }
    home.copy(from).multiplyScalar(far);
    camera.position.copy(home);
    camera.lookAt(0, 0, 0);
  };
  const observer = new ResizeObserver(fit);
  observer.observe(container);
  fit();

  /* ---- Pictures ---- */

  let stepAt = 0;
  let stepMs = 90;
  let labelsLeft = 0;
  let frameId = 0;
  let last = performance.now();

  const animate = () => {
    frameId = requestAnimationFrame(animate);
    const now = performance.now();
    const seconds = Math.min((now - last) / 1000, 0.1);
    last = now;
    const part = Math.min(1, (now - stepAt) / stepMs);
    if (stepAt) labelsLeft -= seconds;

    Object.values(riders).forEach((rider) => {
      if (rider.isAlive) {
        const head = along(rider.path, part);
        rider.head.position.set(head[0], 0.35, head[1]);
        rider.label.position.set(head[0], 3.2, head[1]);
        rider.shield.rotation.y += 3 * seconds;
        // The run from the last step to the head only makes sense when they are side by side
        const start = place(rider.path[0]);
        const isNear = Math.abs(start[0] - head[0]) + Math.abs(start[1] - head[1]) < 3;
        drawTrail(rider, isNear ? head : null);
      } else if (rider.fading < FADE_SECONDS) {
        rider.fading += reduced ? FADE_SECONDS : seconds;
        drawTrail(rider, null);
      }
      rider.head.visible = rider.isAlive;
      rider.label.visible = rider.isAlive && labelsLeft > 0;
      rider.label.material.opacity = Math.min(1, labelsLeft * 2);
    });
    orbs.forEach(({ sprite }, index) => {
      if (!reduced) sprite.position.y = 1.6 + Math.sin(now / 300 + index) * 0.25;
    });
    moveSparks(seconds);
    scenery.update(seconds);
    camera.position.copy(home);
    if (shake > 0.002) {
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.z += (Math.random() - 0.5) * shake;
      shake *= Math.exp(-9 * seconds);
    }
    renderer.render(scene, camera);
  };
  frameId = requestAnimationFrame(animate);

  const angles = { right: 0, up: Math.PI / 2, left: Math.PI, down: -Math.PI / 2 };
  const show = ({ riders: states, edge, orbs: list }: Pick<StepMessage, 'riders' | 'edge' | 'orbs'>) => {
    states.forEach(({ seat, direction, alive, shield, slow, boost }) => {
      const rider = riders[seat];
      const { cells, path } = field.riders[seat];
      if (rider.isAlive && !alive) rider.fading = 0;
      if (alive) {
        // Without the cells of this step, which the head still has to reach
        rider.runs = toRuns(cells.slice(0, Math.max(1, cells.length - path.length + 1)));
        rider.path = path;
      }
      rider.isAlive = alive;
      rider.head.rotation.y = angles[direction];
      rider.head.scale.setScalar(slow ? 0.75 : boost ? 1.25 : 1);
      rider.shield.visible = shield;
    });
    burn(edge);
    drawOrbs(list);
  };

  return {
    isTurned: () => turned,
    start: (round) => {
      field.start(round);
      Object.values(riders).forEach((rider) => {
        rider.isAlive = false;
        rider.runs = [];
        rider.fading = 0;
      });
      stepAt = round.seconds ? 0 : performance.now();
      labelsLeft = LABEL_SECONDS;
      show(round);
    },
    step: (step) => {
      field.apply(step);
      stepAt = performance.now();
      // A little longer than a step takes, so that the riders don't stop when the next one is late
      stepMs = 1080 / step.speed;
      show(step);
      step.events.forEach((event) => {
        if (reduced) return;
        const { color } = riders[event.seat];
        if (event.type === 'crash') {
          burst([event.x, event.y], color);
          shake = 1.6 * SCALE;
        } else if (event.type === 'orb') burst([event.x, event.y], new THREE.Color(orbLooks[event.orb].color));
        else burst([event.x, event.y], new THREE.Color(orbLooks.shield.color));
      });
    },
    dispose: () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      scenery.dispose();
      scene.traverse((object) => {
        const { geometry, material } = object as Partial<THREE.Mesh>;
        geometry?.dispose();
        [material ?? []].flat().forEach((item) => {
          (item as THREE.MeshBasicMaterial).map?.dispose();
          item.dispose();
        });
        if (object instanceof THREE.InstancedMesh) object.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
