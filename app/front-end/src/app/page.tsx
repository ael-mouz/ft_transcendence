'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import styles from './styles/LandingPage.module.css';

const ThreeScene = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, mount.clientWidth / mount.clientHeight, 0.1, 1000);
    camera.position.z = 30;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.25;
    // The page scrolls on phones, so the wheel and pinch stay with the page
    controls.enableZoom = false;
    controls.autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotateSpeed = 0.8;
    const ambientLight = new THREE.AmbientLight(0xffffff, 1);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(0, 0, 1);
    scene.add(directionalLight);
    // Red and cyan rim lights, like the rest of the interface
    const redLight = new THREE.DirectionalLight(0xff4655, 5);
    redLight.position.set(-8, 4, 2);
    scene.add(redLight);
    const cyanLight = new THREE.DirectionalLight(0x4fe3da, 5);
    cyanLight.position.set(8, 6, -2);
    scene.add(cyanLight);

    const loader = new GLTFLoader();
    loader.load(
      // '/3D/pong.glb',
      // '/3D/ping-pong/scene.gltf',
      '/3D/Makefile.glb',
      (gltf: any) => {
        const model = gltf.scene;
        model.scale.set(0.2, 0.2, 0.2);
        model.position.set(0, 2, 1);
        model.rotation.x = 95;
        scene.add(model);
      },
      undefined,
      (error: any) => {
        // console.error(`Error : ${error}`);
      },
    );

    const initialPosition = new THREE.Vector3(0, 0, 30);
    const targetPosition = new THREE.Vector3(0, 0, 10);
    const duration = 2;
    const clock = new THREE.Clock();

    const animateCamera = () => {
      renderer.render(scene, camera);
      const elapsedTime = clock.getElapsedTime();
      if (elapsedTime < duration) {
        const t = elapsedTime / duration;
        camera.position.lerpVectors(initialPosition, targetPosition, t);
        camera.updateProjectionMatrix();
        requestAnimationFrame(animateCamera);
      } else {
        camera.position.copy(targetPosition);
        camera.updateProjectionMatrix();
      }
    };
    animateCamera();

    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      mount.removeChild(renderer.domElement);
      renderer.dispose();
      controls.dispose();
    };
  }, []);

  return <div ref={mountRef} className={styles.scene} aria-hidden />;
};

const LandingPage = () => {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className="wordmark">VAL-PONG</span>
        <Link className="button quiet small" href="/sign-in">
          Sign in
        </Link>
      </header>
      <main className={styles.hero}>
        <ThreeScene />
        <div className={styles.copy}>
          <h1 className={styles.headline}>
            First to
            <br />
            <em>seven</em>
            <br />
            wins
          </h1>
          <p className={styles.lead}>
            3D ping pong in your browser. Play a friend on one keyboard, find an opponent online, or fight through an
            eight-player knockout.
          </p>
          <div className={styles.actions}>
            <Link className={`button ${styles.cta}`} href="/sign-up">
              Create account
            </Link>
            <Link className={`button quiet ${styles.cta}`} href="/sign-in">
              Sign in
            </Link>
          </div>
        </div>
      </main>
      <footer className={styles.footer}>
        <span>© 2024 ft_transcendence</span>
        <a href="https://github.com/zakarm/ft_transcendence" target="_blank" rel="noopener noreferrer">
          Made by zmrabet, ael-mouz, mfouadi and onouakch
        </a>
      </footer>
    </div>
  );
};

export default LandingPage;
