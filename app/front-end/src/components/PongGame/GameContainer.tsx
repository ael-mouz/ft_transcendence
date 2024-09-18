import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { TableColors, createTableCamera, paint } from '@/lib/game/tableView';
import styles from './PongGame.module.css';
import Surface from './Surface';
import Boundary from './Boundary';
import Wall from './Wall';
import Ball from './Ball';
import Paddle from './Paddle';

interface Props {
  colors: TableColors;
  view: string;
}

const GameContainer: React.FC<Props> = ({ colors, view }: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const tableRef = useRef<{ paint: (colors: TableColors) => void; show: (view: string) => void } | null>(null);
  const animateIdRef = useRef<number | null>(null);

  useEffect(() => {
    const { current: container } = containerRef;
    if (!container) return;

    // Dispose of existing WebGL resources if they exist
    if (rendererRef.current) {
      rendererRef.current.dispose();
      container.removeChild(rendererRef.current.domElement);
    }
    if (sceneRef.current) {
      sceneRef.current?.traverse((object: THREE.Object3D) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          if (object.material instanceof THREE.Material) {
            object.material.dispose();
          } else if (Array.isArray(object.material)) {
            if (Array.isArray(object.material)) {
              object.material.forEach((material: THREE.Material) => material.dispose());
            }
          }
        }
      });
    }

    // Initialize scene, camera, and renderer
    const width = container.clientWidth;
    const height = container.clientHeight;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);

    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.set(25, 15, 16);

    const renderer = new THREE.WebGLRenderer();
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const tableCamera = createTableCamera(camera, renderer.domElement, view);
    tableCamera.show(view, 3);

    // Store references to clean up later
    rendererRef.current = renderer;
    sceneRef.current = scene;
    cameraRef.current = camera;

    const [tableHex, ballHex, paddleHex] = [colors.table_color, colors.ball_color, colors.paddle_color].map((color) =>
      new THREE.Color(color).getHex(),
    );
    const surface = new Surface(10, 5, 1, 1, tableHex);
    surface.addToScene(scene);

    const boundaries: {
      width: number;
      height: number;
      depth: number;
      positions: number[];
    }[] = [
      { width: 10, height: 0.02, depth: 0.05, positions: [0, 0.01, -2.5] },
      { width: 10, height: 0.02, depth: 0.05, positions: [0, 0.01, 2.5] },
      { width: 0.05, height: 0.02, depth: 5, positions: [-5, 0.01, 0] },
      { width: 0.05, height: 0.02, depth: 5, positions: [5, 0.01, 0] },
      { width: 0.05, height: 0.02, depth: 5, positions: [0, 0.01, 0] },
    ];
    const lines = boundaries.map(({ width, height, depth, positions }) => {
      const boundary = new Boundary(width, height, depth, positions, paddleHex);
      boundary.addToScene(scene);
      return boundary.mesh;
    });

    const ball = new Ball(0.1, 46, 46, ballHex, [0, 0.1, 0], 0, 0);
    ball.addToScene(scene);

    const wall1 = new Wall(10, 0.5, 0.1, tableHex, [0, 0.2, 2.6]);
    const wall2 = new Wall(10, 0.5, 0.1, tableHex, [0, 0.2, -2.6]);
    wall1.addToScene(scene);
    wall2.addToScene(scene);

    const paddle1 = new Paddle(0.2, 0.2, 1, paddleHex, [-4.8, 0.15, 0]);
    const paddle2 = new Paddle(0.2, 0.2, 1, paddleHex, [4.8, 0.15, 0]);
    paddle1.addToScene(scene);
    paddle2.addToScene(scene);

    tableRef.current = {
      paint: (colors) => {
        paint([surface.mesh, wall1.mesh, wall2.mesh], colors.table_color);
        paint([ball.mesh], colors.ball_color);
        paint([paddle1.mesh, paddle2.mesh, ...lines], colors.paddle_color);
      },
      show: tableCamera.show,
    };

    const ambientLight = new THREE.AmbientLight(0xffffff, 1);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
    directionalLight.position.set(0, 10, 0);
    scene.add(directionalLight);

    const light = new THREE.PointLight(0xffffff, 1);
    light.position.copy(ball.mesh.position).y += 0.1;
    scene.add(light);

    const handleResize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      tableCamera.resize(width / height);
      renderer.setSize(width, height);
    };

    window.addEventListener('resize', handleResize);

    const animate = () => {
      animateIdRef.current = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      tableCamera.dispose();
      if (animateIdRef.current !== null) {
        cancelAnimationFrame(animateIdRef.current);
      }
      renderer.dispose();
      container.removeChild(renderer.domElement);

      sceneRef.current?.traverse((object: THREE.Object3D) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          if (object.material instanceof THREE.Material) {
            object.material.dispose();
          } else if (Array.isArray(object.material)) {
            object.material.forEach((material: THREE.Material) => material.dispose());
          }
        }
      });

      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      tableRef.current = null;
      animateIdRef.current = null;
    };
  }, []);

  useEffect(() => {
    tableRef.current?.paint(colors);
  }, [colors.table_color, colors.ball_color, colors.paddle_color]);

  const isFirstView = useRef<boolean>(true);
  useEffect(() => {
    if (!isFirstView.current) tableRef.current?.show(view);
    isFirstView.current = false;
  }, [view]);

  return <div className={styles.preview} ref={containerRef} />;
};

export default GameContainer;
