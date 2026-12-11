import * as THREE from 'three';
import { createProductModel, createStudioEnvironment } from './product-model.js';

export function initProductStudio({ reduced = false } = {}) {
  const cards = [...document.querySelectorAll('.model-card')];
  if (!cards.length) return null;

  const viewports = cards.map((card) => createViewport(card, reduced)).filter(Boolean);
  return {
    dispose() {
      viewports.forEach((viewport) => viewport.dispose());
    },
  };
}

function createViewport(card, reduced) {
  const visual = card.querySelector('.card__visual');
  if (!visual) return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  const canvas = renderer.domElement;
  canvas.className = 'product-studio__canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${card.dataset.model || 'HW'} Wärmepumpe. Ziehen oder Pfeiltasten zum Drehen.`);
  visual.prepend(canvas);
  visual.classList.add('has-product-studio');

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 60);
  camera.position.set(4.2, 3.05, 5.8);
  camera.lookAt(0, 1.35, 0);
  scene.add(new THREE.HemisphereLight(0xe7efe9, 0x08110c, 1.35));
  const key = new THREE.DirectionalLight(0xf4f7f2, 3.2);
  key.position.set(-3, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -2;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc8ded0, 2.1);
  rim.position.set(4, 3, -4);
  scene.add(rim);
  const warm = new THREE.PointLight(0xffdca8, 8, 12, 2);
  warm.position.set(-3, 2, 3);
  scene.add(warm);

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.25, .08, 96),
    new THREE.MeshStandardMaterial({ color: 0x101915, metalness: .35, roughness: .5 }),
  );
  platform.position.y = -.06;
  platform.receiveShadow = true;
  scene.add(platform);
  const model = createProductModel(card.dataset.model || 'HW-09');
  scene.add(model);

  const button = card.querySelector('[data-inspect]');
  let rotation = -.38;
  let tilt = 0;
  let auto = false;
  let visible = true;
  let raf = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function render() {
    model.rotation.y = rotation;
    model.rotation.x = tilt;
    renderer.render(scene, camera);
  }

  function frame() {
    raf = 0;
    if (!visible) return;
    if (auto && !dragging && !reduced) rotation += .0022;
    const rotor = model.userData.fanRotor;
    if (rotor && !reduced && auto) rotor.rotation.z += .008;
    render();
    if (auto && !reduced) raf = requestAnimationFrame(frame);
  }

  function sync() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && auto && !reduced) raf = requestAnimationFrame(frame);
    else render();
  }

  function resize() {
    const width = visual.clientWidth;
    const height = visual.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  }

  function setAuto(value) {
    auto = Boolean(value) && !reduced;
    if (button) {
      button.setAttribute('aria-pressed', String(auto));
      button.textContent = auto ? 'Rotation stoppen' : '360° drehen';
    }
    sync();
  }

  function pointerDown(event) {
    dragging = true;
    auto = false;
    if (button) {
      button.setAttribute('aria-pressed', 'false');
      button.textContent = '360° drehen';
    }
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  }
  function pointerMove(event) {
    if (!dragging) return;
    rotation += (event.clientX - lastX) * .012;
    tilt = Math.max(-.12, Math.min(.12, tilt + (event.clientY - lastY) * .003));
    lastX = event.clientX;
    lastY = event.clientY;
    render();
  }
  function pointerUp(event) {
    dragging = false;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    sync();
  }
  function keydown(event) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) return;
    event.preventDefault();
    auto = false;
    if (button) button.setAttribute('aria-pressed', 'false');
    if (event.key === 'ArrowLeft') rotation -= .16;
    if (event.key === 'ArrowRight') rotation += .16;
    if (event.key === 'ArrowUp') tilt = Math.max(-.12, tilt - .04);
    if (event.key === 'ArrowDown') tilt = Math.min(.12, tilt + .04);
    if (event.key === 'Home') { rotation = -.38; tilt = 0; }
    render();
  }

  button?.addEventListener('click', () => setAuto(!auto));
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);
  canvas.addEventListener('keydown', keydown);
  card.addEventListener('mouseenter', () => { if (!reduced) setAuto(true); });
  card.addEventListener('mouseleave', () => { if (!dragging) setAuto(false); });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(visual);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }, { rootMargin: '30% 0px' });
  visibility.observe(visual);
  resize();
  sync();

  return {
    dispose() {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      visibility.disconnect();
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('pointermove', pointerMove);
      canvas.removeEventListener('pointerup', pointerUp);
      canvas.removeEventListener('pointercancel', pointerUp);
      canvas.removeEventListener('keydown', keydown);
      const geometries = new Set();
      const materials = new Set();
      const textures = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) {
          const list = Array.isArray(object.material) ? object.material : [object.material];
          list.forEach((material) => {
            materials.add(material);
            if (material.map) textures.add(material.map);
            if (material.bumpMap) textures.add(material.bumpMap);
          });
        }
      });
      geometries.forEach((geometry) => geometry.dispose());
      textures.forEach((texture) => texture.dispose());
      materials.forEach((material) => material.dispose());
      scene.environment?.dispose?.();
      renderer.dispose();
      canvas.remove();
    },
  };
}
