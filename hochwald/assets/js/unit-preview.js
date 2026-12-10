import * as THREE from 'three';
import { createHeatPump } from './scene-house.js';

export function initUnitPreview({ reduced = false } = {}) {
  if (reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return null;
  const cards = [...document.querySelectorAll('.model-card')];
  if (!cards.length) return null;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 50);
  camera.position.set(3.3, 2.45, 4.2);
  camera.lookAt(0, .95, 0);
  scene.add(new THREE.HemisphereLight(0xe4f0e8, 0x0b1711, 2.2));
  const key = new THREE.DirectionalLight(0xf0f7f1, 3.2);
  key.position.set(-3, 6, 5);
  scene.add(key);
  const edge = new THREE.DirectionalLight(0x4fe08f, 1.8);
  edge.position.set(4, 2, -4);
  scene.add(edge);
  const model = createHeatPump('HW');
  scene.add(model);

  let active = false;
  let raf = 0;
  let last = 0;
  let rotation = -.35;

  function size() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const width = parent.clientWidth;
    const height = parent.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();
  }

  function draw(time = 0) {
    if (active) {
      if (time - last > 16) {
        rotation += .008;
        last = time;
      }
    }
    model.rotation.y = rotation;
    renderer.render(scene, camera);
    if (active) raf = requestAnimationFrame(draw);
  }

  function enter(event) {
    const visual = event.currentTarget.querySelector('.card__visual');
    if (!visual) return;
    visual.append(canvas);
    visual.classList.add('has-preview');
    active = true;
    cancelAnimationFrame(raf);
    size();
    raf = requestAnimationFrame(draw);
  }
  function leave() {
    active = false;
    cancelAnimationFrame(raf);
    draw(performance.now());
  }
  cards.forEach((card) => {
    card.addEventListener('mouseenter', enter);
    card.addEventListener('mouseleave', leave);
  });
  addEventListener('resize', size, { passive: true });
  return { dispose() { cancelAnimationFrame(raf); renderer.dispose(); } };
}
