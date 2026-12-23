import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import createRenderer from '@/lib/game/renderer';
import { motionIsReduced } from '@/lib/preferences';
import styles from '@/app/styles/LandingPage.module.css';

const ThreeScene = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, mount.clientWidth / mount.clientHeight, 0.1, 1000);
    camera.position.z = 30;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createRenderer(mount, { alpha: true });
    } catch {
      // It is only a decoration here
      return;
    }
    renderer.setSize(mount.clientWidth, mount.clientHeight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.25;
    // The page scrolls on phones, so the wheel and pinch stay with the page
    controls.enableZoom = false;
    controls.autoRotate = !motionIsReduced();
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

export default ThreeScene;
