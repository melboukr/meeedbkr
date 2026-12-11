import * as THREE from 'three';
import type { Theme } from './theme';

export function createRelayView(renderer: THREE.WebGLRenderer, canvas: HTMLCanvasElement, robot: THREE.Group) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, .1, 1000);
  camera.position.set(0, 0, 250);
  scene.add(robot);

  const ambient = new THREE.HemisphereLight(0xe1f2ff, 0x9c7664, 2.65);
  const key = new THREE.DirectionalLight(0xffe1c1, 3.1);
  key.position.set(-75, 100, 120);
  const rim = new THREE.DirectionalLight(0x83cae2, 1.55);
  rim.position.set(110, -75, 60);
  scene.add(ambient, key, rim);

  const portrait = document.querySelector<HTMLElement>('#relay-portrait')!;

  function render(theme: Theme) {
    const bounds = canvas.getBoundingClientRect();
    const marker = portrait.getBoundingClientRect();
    if (!marker.width || !bounds.width || !bounds.height) return;

    if (camera.right !== bounds.width || camera.top !== bounds.height) {
      camera.right = bounds.width;
      camera.top = bounds.height;
      camera.updateProjectionMatrix();
    }
    robot.position.set(
      marker.left - bounds.left + marker.width / 2,
      bounds.bottom - marker.bottom + marker.height / 2,
      0,
    );
    robot.scale.setScalar(Math.min(marker.width, marker.height) / 4);
    ambient.intensity = theme === 'dark' ? 2.35 : 2.7;
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.autoClear = autoClear;
  }

  return { render };
}
