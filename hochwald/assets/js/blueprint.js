import * as THREE from 'three';
import { createProductModel, createStudioEnvironment } from './product-model.js';

const PART_DIRECTIONS = {
  casing: [0, 0, -.72],
  frame: [0, 0, .42],
  fan: [-1.05, 0, .82],
  louvers: [1.05, 0, .58],
  service: [.85, -.18, .82],
  mounting: [0, -.34, .15],
  sensor: [.35, .18, 1],
};
const MODEL_NAMES = ['HW-06', 'HW-09', 'HW-12'];

function createBlueprintModel(source) {
  const root = new THREE.Group();
  const parts = {};
  const lineMaterials = [];
  const lineGeometries = [];
  source.updateMatrixWorld(true);

  for (const [name, sourcePart] of Object.entries(source.userData.parts || {})) {
    const part = new THREE.Group();
    part.name = name;
    root.add(part);
    parts[name] = part;
    sourcePart.traverse((object) => {
      if (!object.isMesh || !object.visible) return;
      const holder = new THREE.Group();
      holder.matrix.copy(object.matrixWorld);
      holder.matrix.decompose(holder.position, holder.quaternion, holder.scale);

      const occlusion = new THREE.Mesh(object.geometry, new THREE.MeshBasicMaterial({
        color: 0x07130f,
        transparent: true,
        opacity: .94,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }));
      occlusion.renderOrder = 0;
      const edges = new THREE.EdgesGeometry(object.geometry, 18);
      const material = new THREE.LineBasicMaterial({
        color: 0xa8d9c0,
        transparent: true,
        opacity: .8,
        depthWrite: false,
        toneMapped: false,
      });
      const lines = new THREE.LineSegments(edges, material);
      lines.renderOrder = 1;
      holder.add(occlusion, lines);
      part.add(holder);
      lineMaterials.push(material);
      lineGeometries.push(edges);
    });
  }
  return { root, parts, lineMaterials, lineGeometries };
}

function makeLabel(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  context.fillStyle = 'rgba(168,217,192,.82)';
  context.font = '24px "JetBrains Mono", monospace';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, 128, 32);
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(.68, .17, 1);
  return sprite;
}

function dimension(a, b, label, offset = new THREE.Vector3()) {
  const group = new THREE.Group();
  const material = new THREE.LineDashedMaterial({
    color: 0x79aa92,
    dashSize: .055,
    gapSize: .04,
    transparent: true,
    opacity: .58,
    toneMapped: false,
  });
  const geometry = new THREE.BufferGeometry().setFromPoints([a, b]);
  const line = new THREE.Line(geometry, material);
  line.computeLineDistances();
  group.add(line);
  const direction = b.clone().sub(a).normalize();
  const tickDirection = new THREE.Vector3(-direction.y, direction.x, 0).multiplyScalar(.08);
  for (const point of [a, b]) {
    const tickGeometry = new THREE.BufferGeometry().setFromPoints([
      point.clone().add(tickDirection),
      point.clone().sub(tickDirection),
    ]);
    group.add(new THREE.Line(tickGeometry, material));
  }
  const sprite = makeLabel(label);
  sprite.position.copy(a).lerp(b, .5).add(offset);
  group.add(sprite);
  return group;
}

function createDimensionGroup() {
  const group = new THREE.Group();
  group.add(dimension(new THREE.Vector3(-1.55, 0, 0), new THREE.Vector3(-1.55, 2.7, 0), 'H', new THREE.Vector3(-.32, 0, 0)));
  group.add(dimension(new THREE.Vector3(-1.18, -.28, 0), new THREE.Vector3(1.18, -.28, 0), 'B', new THREE.Vector3(0, -.24, 0)));
  group.add(dimension(new THREE.Vector3(1.45, 0, -.62), new THREE.Vector3(1.45, 0, .62), 'T', new THREE.Vector3(.3, 0, 0)));
  return group;
}

function disposeTree(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) {
      const list = Array.isArray(object.material) ? object.material : [object.material];
      list.forEach((material) => {
        materials.add(material);
        if (material.map) textures.add(material.map);
      });
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => material.dispose());
}

export function initBlueprint({ canvas, shell, reduced = false } = {}) {
  if (!canvas || !shell) return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  const environment = createStudioEnvironment(renderer);
  scene.environment = environment;
  scene.add(new THREE.HemisphereLight(0xe7efe9, 0x08110c, 1.2));
  const key = new THREE.DirectionalLight(0xf4f7f2, 3.1);
  key.position.set(-3, 6, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb9d9c8, 2);
  rim.position.set(4, 3, -4);
  scene.add(rim);

  const grid = new THREE.GridHelper(12, 24, 0x4f8a6c, 0x1b4a36);
  grid.position.y = -.05;
  grid.material.transparent = true;
  grid.material.opacity = .38;
  grid.material.depthWrite = false;
  scene.add(grid);
  const dimensions = createDimensionGroup();
  scene.add(dimensions);

  const mainCamera = new THREE.OrthographicCamera(-4, 4, 3, -3, .1, 100);
  mainCamera.position.set(5.2, 3.8, 7.4);
  const sideCamera = new THREE.OrthographicCamera(-3, 3, 2, -2, .1, 100);
  sideCamera.position.set(7, 1.8, .01);
  sideCamera.up.set(0, 1, 0);
  const topCamera = new THREE.OrthographicCamera(-3, 3, 2, -2, .1, 100);
  topCamera.position.set(0, 8, .001);
  topCamera.up.set(0, 0, -1);
  const target = new THREE.Vector3(0, 1.3, 0);
  const mainBase = new THREE.Vector3(5.2, 3.8, 7.4);
  let pointerX = 0;
  let pointerY = 0;

  let solidRoot = null;
  let blueprintRoot = null;
  let solidParts = {};
  let blueprintParts = {};
  let lineMaterials = [];
  let lineGeometries = [];
  let modelName = 'HW-09';
  let view = 'blueprint';
  let explodeTarget = 0;
  let explodeCurrent = 0;
  let reveal = 0;
  let revealTarget = 1;
  let visible = true;
  let raf = 0;

  function buildModel(name) {
    if (solidRoot) scene.remove(solidRoot);
    if (blueprintRoot) scene.remove(blueprintRoot);
    if (solidRoot) disposeTree(solidRoot);
    if (blueprintRoot) disposeTree(blueprintRoot);

    const source = createProductModel(name);
    solidRoot = source;
    solidParts = source.userData.parts || {};
    scene.add(solidRoot);
    const blueprint = createBlueprintModel(source);
    blueprintRoot = blueprint.root;
    blueprintParts = blueprint.parts;
    lineMaterials = blueprint.lineMaterials;
    lineGeometries = blueprint.lineGeometries;
    scene.add(blueprintRoot);
    modelName = name;
    reveal = 0;
    revealTarget = 1;
    applyVisibility();
    updateModelButtons();
  }

  function applyVisibility() {
    if (solidRoot) solidRoot.visible = view === 'product';
    if (blueprintRoot) blueprintRoot.visible = view === 'blueprint';
    const blueprintOnly = view === 'blueprint';
    grid.visible = blueprintOnly;
    dimensions.visible = blueprintOnly;
    shell.classList.toggle('is-product', !blueprintOnly);
    shell.querySelectorAll('.blueprint-only').forEach((element) => {
      element.hidden = !blueprintOnly;
    });
  }

  function updateModelButtons() {
    shell.querySelectorAll('[data-blueprint-model]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.blueprintModel === modelName));
    });
    const title = shell.querySelector('[data-blueprint-title]');
    if (title) title.textContent = modelName;
  }

  function setView(next) {
    view = next === 'product' ? 'product' : 'blueprint';
    shell.querySelectorAll('[data-blueprint-view]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.blueprintView === view));
    });
    if (view === 'blueprint') {
      reveal = 0;
      revealTarget = 1;
    }
    applyVisibility();
    if (reduced) render();
  }

  function setExplode(value) {
    explodeTarget = Math.max(0, Math.min(1, value));
    const button = shell.querySelector('[data-blueprint-explode]');
    if (button) {
      button.setAttribute('aria-pressed', String(explodeTarget > .5));
      button.textContent = explodeTarget > .5 ? 'Zusammenbau' : 'Explosionsansicht';
    }
    const slider = shell.querySelector('[data-blueprint-explode-range]');
    if (slider) slider.value = String(Math.round(explodeTarget * 100));
  }

  function applyExplosion() {
    for (const parts of [solidParts, blueprintParts]) {
      for (const [name, group] of Object.entries(parts)) {
        const direction = PART_DIRECTIONS[name] || [0, 0, 0];
        group.position.set(
          direction[0] * explodeCurrent,
          direction[1] * explodeCurrent,
          direction[2] * explodeCurrent,
        );
      }
    }
  }

  function setCamera(camera, aspect, frustum = 4.9) {
    camera.left = -frustum * aspect / 2;
    camera.right = frustum * aspect / 2;
    camera.top = frustum / 2;
    camera.bottom = -frustum / 2;
    camera.updateProjectionMatrix();
  }

  function renderViewport(camera, x, y, width, height, clear = true) {
    renderer.setViewport(x, y, width, height);
    renderer.setScissor(x, y, width, height);
    if (clear) renderer.clear();
    renderer.render(scene, camera);
  }

  function updateCallouts() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    for (const element of shell.querySelectorAll('.blueprint-callout')) {
      const part = blueprintParts[element.dataset.part];
      if (!part || view !== 'blueprint') {
        element.style.opacity = '0';
        continue;
      }
      const bounds = new THREE.Box3().setFromObject(part);
      const center = bounds.getCenter(new THREE.Vector3());
      center.project(mainCamera);
      const x = (center.x * .5 + .5) * width;
      const y = (-center.y * .5 + .5) * height;
      const visible = center.z > -1 && center.z < 1 && x > 0 && x < width && y > 0 && y < height;
      element.style.opacity = visible ? '1' : '0';
      element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      element.classList.toggle('is-flipped', x > width * .62);
    }
  }

  function render() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    explodeCurrent += (explodeTarget - explodeCurrent) * (reduced ? 1 : .08);
    applyExplosion();
    if (view === 'blueprint' && !reduced) {
      reveal += (revealTarget - reveal) * .07;
      lineGeometries.forEach((geometry, index) => {
        const count = geometry.attributes.position.count;
        const local = Math.max(0, Math.min(1, reveal * 1.35 - index * .0007));
        geometry.setDrawRange(0, Math.floor(count * local));
      });
      lineMaterials.forEach((material) => { material.opacity = .76; });
    }

    const aspect = width / height;
    const frustum = 4.6 + explodeCurrent * 1.3;
    mainCamera.position.set(
      mainBase.x + pointerX * .24,
      mainBase.y + pointerY * .16,
      mainBase.z,
    );
    mainCamera.lookAt(target);
    setCamera(mainCamera, aspect, frustum);
    renderer.setScissorTest(false);
    renderer.setClearColor(0x07130f, 1);
    renderer.clear();
    renderViewport(mainCamera, 0, 0, width, height, true);

    if (view === 'blueprint' && width >= 960) {
      const insetWidth = Math.min(220, width * .2);
      const insetHeight = 132;
      const right = width - insetWidth - 24;
      renderer.setScissorTest(true);
      setCamera(sideCamera, insetWidth / insetHeight, 4.2);
      sideCamera.lookAt(target);
      renderViewport(sideCamera, right, height - insetHeight - 24, insetWidth, insetHeight, true);
      setCamera(topCamera, insetWidth / insetHeight, 4.2);
      topCamera.lookAt(0, 0, 0);
      renderViewport(topCamera, right, 24, insetWidth, insetHeight, true);
    }
    renderer.setScissorTest(false);
    updateCallouts();
  }

  function frame() {
    raf = 0;
    if (!visible || reduced) return;
    render();
    raf = requestAnimationFrame(frame);
  }

  function sync() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && !reduced) raf = requestAnimationFrame(frame);
    else render();
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    render();
  }

  function pointerMove(event) {
    if (event.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / rect.width - .5) * 2;
    pointerY = -((event.clientY - rect.top) / rect.height - .5) * 2;
  }
  function pointerLeave() {
    pointerX = 0;
    pointerY = 0;
  }

  shell.querySelectorAll('[data-blueprint-view]').forEach((button) => {
    button.addEventListener('click', () => setView(button.dataset.blueprintView));
  });
  shell.querySelectorAll('[data-blueprint-model]').forEach((button) => {
    button.addEventListener('click', () => {
      if (MODEL_NAMES.includes(button.dataset.blueprintModel)) buildModel(button.dataset.blueprintModel);
    });
  });
  shell.querySelector('[data-blueprint-explode]')?.addEventListener('click', () => {
    setExplode(explodeTarget > .5 ? 0 : .9);
  });
  shell.querySelector('[data-blueprint-explode-range]')?.addEventListener('input', (event) => {
    explodeTarget = Number(event.target.value) / 100;
    const button = shell.querySelector('[data-blueprint-explode]');
    if (button) {
      button.setAttribute('aria-pressed', String(explodeTarget > .5));
      button.textContent = explodeTarget > .5 ? 'Zusammenbau' : 'Explosionsansicht';
    }
  });
  canvas.addEventListener('pointermove', pointerMove, { passive: true });
  canvas.addEventListener('pointerleave', pointerLeave, { passive: true });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  addEventListener('resize', resize, { passive: true });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }, { rootMargin: '30% 0px' });
  visibility.observe(shell);
  buildModel('HW-09');
  setView('blueprint');
  resize();
  sync();

  return {
    setModel(name) {
      if (!MODEL_NAMES.includes(name) || name === modelName) return;
      buildModel(name);
      if (reduced) render();
    },
    setView(mode) {
      setView(mode);
    },
    get model() { return modelName; },
    dispose() {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      visibility.disconnect();
      removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', pointerMove);
      canvas.removeEventListener('pointerleave', pointerLeave);
      if (solidRoot) disposeTree(solidRoot);
      if (blueprintRoot) disposeTree(blueprintRoot);
      environment.dispose();
      renderer.dispose();
    },
  };
}
