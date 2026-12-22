'use client';
import React, { useState, useEffect, useRef, use } from 'react';
import * as THREE from 'three';
import { TableColors, createTableCamera, paint, tableViews } from '@/lib/game/tableView';
import { lastColors, loadColors } from '@/lib/game/tableSettings';
import styles from './PongGame.module.css';
import Surface from './Surface';
import Boundary from './Boundary';
import Wall from './Wall';
import Ball from './Ball';
import Paddle from './Paddle';
import { ComputerLevel, computerBallSpeed, createComputer } from '@/lib/game/computer';
import BoardItem from '../BoardItem/BoardItem';
import TableControls from './TableControls';
import Cookies from 'js-cookie';

type SetScore = (
  side: 'side1' | 'side2',
  round: 'quarterfinals' | 'semifinals' | 'finals',
  matchIndex: number,
  userIndex: 0 | 1,
  newscore: number,
) => void;

type PromoteWinner = (
  side: 'side1' | 'side2',
  round: 'quarterfinals' | 'semifinals' | 'finals',
  matchIndex: number,
  userIndex: 0 | 1,
) => void;
type SetPageState = (pageState: string) => void;
interface playerdata {
  name: string;
  imageUrl: string;
}
type SetWinner_ = (winner: playerdata) => void;

const convertHexColor = (hex: string): number => {
  const cleanedHex = hex.replace('#', '');
  return parseInt(cleanedHex, 16);
};

interface LocalGame {
  data: {
    user1name: string;
    user2name: string;
    user1image: string;
    user2image: string;
    side: 'side1' | 'side2';
    round: 'quarterfinals' | 'semifinals' | 'finals';
    matchIndex: number;
    user1Index: 0 | 1;
    user2Index: 0 | 1;
    setScore: SetScore | null;
    promoteWinner: PromoteWinner | null;
    setPageState_: SetPageState | null;
    setWinner: SetWinner_ | null;
    usesetter: 0 | 1;
    difficulty?: string;
    /** Lets the computer play the left paddle. */
    computer?: ComputerLevel;
    onView?: (view: string) => void;
  };
}

const PongGameLocal: React.FC<LocalGame> = ({ data }: LocalGame) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const tableRef = useRef<{ paint: (colors: TableColors) => void; show: (view: string) => void } | null>(null);
  const animateIdRef = useRef<number | null>(null);
  const [colors, setColors] = useState<TableColors>(lastColors);
  const colorsChanged = useRef<boolean>(false);
  const [user1score, setUser1Score] = useState<number>(0);
  const [user2score, setUser2Score] = useState<number>(0);
  useEffect(() => {
    var gameStatus = 'loading';
    setUser1Score(0);
    setUser2Score(0);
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
    camera.position.set(0, 25, 0);
    const renderer = new THREE.WebGLRenderer();
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const startView = Cookies.get('local_table_view') ?? tableViews.horizontal;
    const tableCamera = createTableCamera(camera, renderer.domElement, startView);
    tableCamera.show(startView, 2);

    // Store references to clean up later
    rendererRef.current = renderer;
    sceneRef.current = scene;
    cameraRef.current = camera;

    const { table_color, paddle_color, ball_color } = colors;

    const surface = new Surface(10, 5, 1, 1, convertHexColor(table_color));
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
      const boundary = new Boundary(width, height, depth, positions, convertHexColor(paddle_color));
      boundary.addToScene(scene);
      return boundary.mesh;
    });

    // Same speeds as the online games
    const ballSpeed = data.computer
      ? computerBallSpeed(data.computer)
      : [0.05, 0.1, 0.15][Number(data.difficulty ?? 0)] ?? 0.05;
    const ball = new Ball(0.1, 46, 46, convertHexColor(ball_color), [0, 0.1, 0], ballSpeed, ballSpeed);
    ball.addToScene(scene);

    const wall1 = new Wall(10, 0.5, 0.1, convertHexColor(table_color), [0, 0.2, 2.6]);
    const wall2 = new Wall(10, 0.5, 0.1, convertHexColor(table_color), [0, 0.2, -2.6]);
    wall1.addToScene(scene);
    wall2.addToScene(scene);

    const paddle1 = new Paddle(0.2, 0.2, 1, convertHexColor(paddle_color), [-4.8, 0.15, 0]);
    const paddle2 = new Paddle(0.2, 0.2, 1, convertHexColor(paddle_color), [4.8, 0.15, 0]);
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

    const computerMove = data.computer && createComputer(data.computer);
    // Alone at the keyboard, both pairs of keys move your own paddle
    const leftKeysPaddle = computerMove ? paddle2 : paddle1;

    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.code) {
        case 'KeyS':
          leftKeysPaddle.move(0.1);
          break;
        case 'KeyW':
          leftKeysPaddle.move(-0.1);
          break;
        // Seen from the end of the table, the same moves go left and right
        case 'ArrowDown':
        case 'ArrowLeft':
          paddle2.move(0.1);
          break;
        case 'ArrowUp':
        case 'ArrowRight':
          paddle2.move(-0.1);
          break;
        case 'Space':
          if (gameStatus === 'playing') gameStatus = 'paused';
          else if (gameStatus === 'paused') gameStatus = 'playing';
          break;
        default:
          break;
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      switch (event.code) {
        case 'KeyS':
        case 'KeyW':
          leftKeysPaddle.stop();
          break;
        case 'ArrowUp':
        case 'ArrowDown':
        case 'ArrowLeft':
        case 'ArrowRight':
          paddle2.stop();
          break;
        default:
          break;
      }
    };

    const handleResize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      tableCamera.resize(width / height);
      renderer.setSize(width, height);
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    window.addEventListener('resize', handleResize);

    const startTimer = setTimeout(() => {
      gameStatus = 'playing';
    }, 4000);
    // The game advances 60 steps a second, whatever the refresh rate of the screen
    const stepTime = 1000 / 60;
    let lastFrame = performance.now();
    let pendingTime = 0;
    const animate = () => {
      animateIdRef.current = requestAnimationFrame(animate);
      renderer.render(scene, camera);
      if (gameStatus === 'gameover') {
        handleGameOver();
        // cancelAnimationFrame(animateIdRef.current);
      }
      const now = performance.now();
      pendingTime = Math.min(pendingTime + now - lastFrame, 5 * stepTime);
      lastFrame = now;
      for (; pendingTime >= stepTime; pendingTime -= stepTime) step();
    };
    const step = () => {
      if (gameStatus !== 'playing') return;
      ball.intersect(wall1, wall2, paddle1, paddle2);
      ball.ballUpdate();
      if (computerMove) {
        const { x, z } = ball.mesh.position;
        paddle1.move(
          computerMove({ x, z, velocityX: ball.Velocityx, velocityZ: ball.Velocityz }, paddle1.mesh.position.z),
        );
      }
      paddle1.paddleUpdate();
      paddle2.paddleUpdate();
      const z = Math.random() * 2.2;
      if (ball.mesh.position.x < -5) {
        ball.Velocityx *= -1;
        ball.mesh.position.set(0, 0.1, z);
        paddle1.mesh.position.set(-4.8, 0.15, 0);
        paddle2.mesh.position.set(4.8, 0.15, 0);
        setUser1Score((prevScore: number) => {
          const newscore = prevScore + 1;
          if (newscore === 7 && gameStatus != 'gameover') gameStatus = 'gameover';
          if (newscore > 7) return prevScore;
          return newscore;
        });
      }
      if (ball.mesh.position.x > 5) {
        ball.Velocityx *= -1;
        ball.mesh.position.set(0, 0.1, z);
        paddle1.mesh.position.set(-4.8, 0.15, 0);
        paddle2.mesh.position.set(4.8, 0.15, 0);
        setUser2Score((prevScore: number) => {
          const newscore = prevScore + 1;
          if (newscore === 7 && gameStatus != 'gameover') gameStatus = 'gameover';
          if (newscore > 7) return prevScore;
          return newscore;
        });
      }
      light.position.copy(ball.mesh.position);
    };
    animate();
    let pageStateSet = false;
    let winnerSet = false;
    let intervalId11: NodeJS.Timeout;
    const handleGameOver = () => {
      setUser1Score((prevScore: number) => {
        intervalId11 = setInterval(() => {
          const winner =
            prevScore === 7
              ? { name: data.user1name, imageUrl: data.user1image }
              : { name: data.user2name, imageUrl: data.user2image };
          if (!winnerSet && data.setWinner !== null) {
            data.setWinner(winner);
            winnerSet = true;
          }
        }, 0);
        return prevScore;
      });
      if (data.usesetter === 0) return;
      if (!pageStateSet && data.setPageState_ !== null) {
        data.setPageState_('Tournamentlobby');
        pageStateSet = true;
      }
    };
    return () => {
      clearTimeout(startTimer);
      clearInterval(intervalId11);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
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
    let isCurrent = true;
    loadColors()
      .then((saved) => {
        // Colors picked while this was loading win
        if (!isCurrent || colorsChanged.current) return;
        setColors(saved);
        tableRef.current?.paint(saved);
      })
      .catch(() => {}); // The last colors of this browser stay
    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    if (data.usesetter === 0) return;
    let intervalId1: NodeJS.Timeout;
    let intervalId2: NodeJS.Timeout;

    setUser1Score((prevScore: number) => {
      intervalId1 = setInterval(() => {
        if (data.setScore !== null && data.promoteWinner !== null) {
          data.setScore(data.side, data.round, data.matchIndex, data.user1Index, prevScore);
          if (prevScore === 7) data.promoteWinner(data.side, data.round, data.matchIndex, data.user1Index);
        }
      }, 0);
      return prevScore;
    });
    setUser2Score((prevScore: number) => {
      intervalId2 = setInterval(() => {
        const side = data.round != 'finals' ? data.side : 'side2';
        const userIndex = data.round != 'finals' ? data.user2Index : data.user1Index;
        if (data.setScore !== null && data.promoteWinner !== null) {
          data.setScore(side, data.round, data.matchIndex, userIndex, prevScore);
          if (prevScore === 7) data.promoteWinner(side, data.round, data.matchIndex, userIndex);
        }
      }, 0);
      return prevScore;
    });
    return () => {
      clearInterval(intervalId1);
      clearInterval(intervalId2);
    };
  }, [user1score, user2score]);

  return (
    <div className={styles.table}>
      <div className={styles.scoreboard}>
        <BoardItem championName={data.user2name} score={user2score} imageSrc={data.user2image} />
        <BoardItem championName={data.user1name} score={user1score} imageSrc={data.user1image} />
      </div>
      <div className={styles.canvas} ref={containerRef} />
      <TableControls
        colors={colors}
        onColors={(newColors) => {
          colorsChanged.current = true;
          setColors(newColors);
          tableRef.current?.paint(newColors);
        }}
        onView={(view) => {
          Cookies.set('local_table_view', view);
          tableRef.current?.show(view);
          data.onView?.(view);
        }}
      />
    </div>
  );
};

export default PongGameLocal;
