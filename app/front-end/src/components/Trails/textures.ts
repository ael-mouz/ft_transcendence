import * as THREE from 'three';
import { orbs } from '@/lib/game/arsenal';
import type { Orb } from '@/lib/trails/types';

function draw(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) paint(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The grid. Every fourth line is stronger, to judge distances by. */
export function floorTexture(floor: string, line: string, width: number, height: number) {
  const size = 32;
  const texture = draw(width * size, height * size, (context) => {
    context.fillStyle = floor;
    context.fillRect(0, 0, width * size, height * size);
    context.strokeStyle = line;
    const stroke = (index: number, path: () => void) => {
      context.globalAlpha = index % 4 ? 0.07 : 0.24;
      context.lineWidth = index % 4 ? 1.5 : 3;
      context.beginPath();
      path();
      context.stroke();
    };
    for (let x = 0; x <= width; x++)
      stroke(x, () => {
        context.moveTo(x * size, 0);
        context.lineTo(x * size, height * size);
      });
    for (let y = 0; y <= height; y++)
      stroke(y, () => {
        context.moveTo(0, y * size);
        context.lineTo(width * size, y * size);
      });
  });
  texture.anisotropy = 8;
  return texture;
}

/** Light on the floor: across a trail, or around a rider. */
export function glowTexture(isRound = false) {
  return draw(64, 64, (context) => {
    const gradient = isRound
      ? context.createRadialGradient(32, 32, 0, 32, 32, 32)
      : context.createLinearGradient(0, 0, 0, 64);
    const stops: [number, number][] = isRound
      ? [
          [0, 0.9],
          [0.4, 0.3],
          [1, 0],
        ]
      : [
          [0, 0],
          [0.3, 0.25],
          [0.5, 1],
          [0.7, 0.25],
          [1, 0],
        ];
    stops.forEach(([at, strength]) => gradient.addColorStop(at, `rgba(255, 255, 255, ${strength})`));
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  });
}

const sprite = (map: THREE.Texture, width: number, height: number) => {
  const result = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, fog: false }));
  result.scale.set(width, height, 1);
  result.renderOrder = 10;
  return result;
};

export function createLabel(name: string, color: string) {
  const map = draw(512, 96, (context) => {
    context.font = '700 56px Tektur, Changa, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.lineWidth = 12;
    context.strokeStyle = '#0d0d17';
    context.strokeText(name, 256, 48, 500);
    context.fillStyle = color;
    context.fillText(name, 256, 48, 500);
  });
  return sprite(map, 12.8, 2.4);
}

export function createOrbPicture(kind: Orb) {
  const map = draw(128, 128, (context) => {
    context.fillStyle = '#0d0d17';
    context.strokeStyle = orbs[kind].color;
    context.lineWidth = 8;
    context.beginPath();
    context.arc(64, 64, 58, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.translate(25, 25);
    context.scale(3.25, 3.25);
    context.fillStyle = orbs[kind].color;
    context.fill(new Path2D(orbs[kind].icon), 'evenodd');
  });
  return sprite(map, 3.4, 3.4);
}
