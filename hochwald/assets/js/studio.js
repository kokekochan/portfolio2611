import * as T from 'three';
import { createReference, scale, travel } from './aquarea.js';
import { createStudioEnvironment } from './lighting.js';

// Exploded offsets are illustrative. Start closed, then expose the two
// grille segments, cover, terminal and finally the hydraulic assembly.
const sequence = {
  grille: [0.1, 0.3],
  panel: [0.3, 0.5],
  lid: [0.39, 0.59],
  terminal: [0.52, 0.7],
  fan: [0.68, 0.89],
  water: [0.7, 0.9],
};
const targets = [
  ['panel', 490, 595, 215, '01  Frontplatte'],
  ['grille', -260, 1120, 212, '02  Ausblasgitter'],
  ['lid', 160, 1500, 215, '03  Deckplatte'],
  ['terminal', 330, 1260, 185, '04  Anschlusskasten'],
  ['water', 464, 232, 155, '05  Pumpe'],
];

function makeBlueprint(root) {
  const edges = new Map();
  const line = new T.LineBasicMaterial({ color: 0xc2e8d9 });
  const body = new T.MeshBasicMaterial({
    color: 0x0b201a,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 1,
  });
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    if (!edges.has(obj.geometry)) edges.set(obj.geometry, new T.EdgesGeometry(obj.geometry, 23));
    obj.add(new T.LineSegments(edges.get(obj.geometry), line));
    obj.material = body;
    obj.castShadow = false;
  });
  return root;
}

function contactShadow() {
  const texture = document.createElement('canvas');
  texture.width = texture.height = 128;
  const ctx = texture.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,.8)');
  gradient.addColorStop(0.52, 'rgba(0,0,0,.35)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(3.9, 2.4),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(texture), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.01;
  return shadow;
}

export function createStudio(canvas, pin) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.environment = createStudioEnvironment(renderer);
  scene.add(new T.HemisphereLight(0xeeffff, 0x69716a, 1.5));
  const key = new T.DirectionalLight(0xfff9ec, 3.8);
  key.position.set(-4, 7, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.008;
  key.shadow.bias = -0.00025;
  scene.add(key);
  for (const [x, y, z, color, intensity] of [
    [4, 3, -4, 0xe5ffcf, 4],
    [4, 2, 3, 0xdceaff, 1.6],
  ]) {
    const lamp = new T.DirectionalLight(color, intensity);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }

  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const model = createReference();
  const shadow = contactShadow();
  scene.add(model, shadow);
  // Part bounds are constant in their closed pose. Project each translated
  // box instead of assuming a fixed width (especially in the portrait viewer).
  model.updateMatrixWorld(true);
  const bounds = model.children.map((group) => ({ group, box: new T.Box3().setFromObject(group) }));
  const frame = new T.Box3(),
    projected = new T.Box3();
  const rim = new T.PointLight(0xebffbf, 1.65, 2.2, 2);
  scene.add(rim);
  let blueprint, width, height, lastFrame;

  return function draw(progress, index, angle, wire, inspect) {
    const frameKey = [progress, angle, wire, inspect, canvas.clientWidth, canvas.clientHeight].join(':');
    if (lastFrame === frameKey) return;
    lastFrame = frameKey;
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      renderer.setSize(width, height, false);
    }
    if (!width || !height) return;
    if (wire && !blueprint) {
      blueprint = new T.Group();
      for (const group of model.children) blueprint.add(group.clone());
      makeBlueprint(blueprint);
      scene.add(blueprint);
    }
    if (blueprint) blueprint.visible = wire;
    model.visible = shadow.visible = !wire;
    const ease = (start, end) => T.MathUtils.smoothstep(progress, start, end);
    for (const [part, timing] of Object.entries(sequence)) {
      const offset = model.userData.parts[part].position;
      offset.fromArray(travel[part]).multiplyScalar(scale * ease(...timing));
      if (blueprint) blueprint.getObjectByName(part).position.copy(offset);
    }

    const aspect = width / height;
    const azimuth = 0.48 - 0.24 * ease(0.24, 0.68) + T.MathUtils.degToRad(angle);
    camera.position.set(10 * Math.sin(azimuth), 4.2, 10 * Math.cos(azimuth));
    camera.lookAt(0, 1.4, 0);
    camera.updateMatrixWorld();
    frame.makeEmpty();
    for (const { group, box } of bounds) {
      projected.copy(box).translate(group.position).applyMatrix4(camera.matrixWorldInverse);
      frame.union(projected);
    }
    const half = 0.57 * Math.max(frame.max.y - frame.min.y, (frame.max.x - frame.min.x) / aspect);
    const midX = (frame.min.x + frame.max.x) / 2;
    const midY = (frame.min.y + frame.max.y) / 2;
    camera.top = midY + half;
    camera.bottom = midY - half;
    camera.right = midX + half * aspect;
    camera.left = midX - half * aspect;
    camera.updateProjectionMatrix();

    // Light and label share an anchor in the active group's own coordinates.
    const [part, x, y, z, label] = targets[index];
    const location = model.userData.parts[part].localToWorld(new T.Vector3(x, y, z));
    rim.position.copy(location);
    rim.position.z += 0.85;
    renderer.render(scene, camera);
    location.project(camera);
    pin.hidden = inspect || width < 310;
    const anchor = ((location.x + 1) * width) / 2;
    const margin = width < 1040 ? 150 : 192;
    pin.classList.toggle('flip', anchor > width - margin || (anchor > margin && location.x < 0));
    pin.style.left = (location.x + 1) * 50 + '%';
    pin.style.top = (1 - location.y) * 50 + '%';
    pin.firstElementChild.textContent = label;
  };
}
