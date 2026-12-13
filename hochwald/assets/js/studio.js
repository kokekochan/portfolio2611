import * as T from 'three';
import { createReference, scale, travel } from './aquarea.js';
import { createStudioEnvironment } from './lighting.js';

// Exploded offsets are illustrative. Start closed, then expose the two
// grille segments, cover, terminal and finally the hydraulic assembly.
const sequence = {
  topGrille: [0, 0.215],
  grille: [0.033, 0.27],
  panel: [0.235, 0.47],
  lid: [0.315, 0.545],
  terminal: [0.49, 0.705],
  fan: [0.58, 0.82],
  water: [0.7, 0.925],
};
const targets = [
  ['panel', 490, 595, 215, '01  Frontplatte'],
  ['topGrille', -260, 1120, 212, '02  Ausblasgitter'],
  ['lid', 160, 1500, 215, '03  Deckplatte'],
  ['terminal', 330, 1260, 185, '04  Anschlusskasten'],
  ['water', 464, 232, 155, '05  Pumpe'],
];

// Consolidate the static pieces of each moving part. Rotors keep their
// local axes, while screws, bars and pipe fittings share a draw per finish.
function batch(part) {
  const finishes = new Map();
  for (const child of [...part.children]) {
    if (!child.isMesh) {
      batch(child);
      continue;
    }
    child.updateMatrix();
    if (!finishes.has(child.material)) finishes.set(child.material, []);
    finishes.get(child.material).push(child);
  }
  for (const [material, meshes] of finishes) {
    if (meshes.length < 2) continue;
    const count = meshes.reduce(
      (n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count),
      0,
    );
    const geometry = new T.BufferGeometry();
    for (const key of ['position', 'normal', 'uv']) {
      const size = key === 'uv' ? 2 : 3;
      geometry.setAttribute(key, new T.BufferAttribute(new Float32Array(count * size), size));
    }
    let start = 0;
    for (const mesh of meshes) {
      const shape = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      shape.applyMatrix4(mesh.matrix);
      for (const [key, attr] of Object.entries(geometry.attributes)) {
        attr.array.set(shape.attributes[key].array, start * attr.itemSize);
      }
      start += shape.attributes.position.count;
      part.remove(mesh);
      shape.dispose();
    }
    const combined = new T.Mesh(geometry, material);
    combined.castShadow = combined.receiveShadow = true;
    part.add(combined);
  }
}

function makeBlueprint(root, clip) {
  const edges = new Map();
  const line = new T.LineBasicMaterial({ color: 0xc2e8d9, clippingPlanes: [clip] });
  const body = new T.MeshBasicMaterial({
    color: 0x0b201a,
    clippingPlanes: [clip],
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
  renderer.toneMappingExposure = 1.32;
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
  for (const part of model.children) batch(part);
  const rotors = [380, 1050].map((y) => model.getObjectByName('rotor' + y));
  const section = new T.Plane(new T.Vector3(0, 1, 0), 20);
  const inverse = new T.Plane();
  renderer.localClippingEnabled = true;
  model.traverse((child) => {
    if (child.isMesh) child.material.clippingPlanes = [inverse];
  });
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
  const guides = new T.Group();
  scene.add(guides);
  const dash = new T.LineDashedMaterial({
    color: 0xcaf987,
    opacity: 0.7,
    transparent: true,
    dashSize: 0.043,
    gapSize: 0.036,
  });
  for (const [part, x, y, z] of [
    ['panel', 550, 1440, 198],
    ['panel', 550, 73, 198],
    ['grille', -570, 60, 205],
    ['topGrille', -570, 1460, 205],
    ['lid', -562, 1480, 20],
    ['lid', 565, 1480, 20],
    ['terminal', 330, 1260, 178],
    ['water', 465, 232, 140],
    ['fan', -267, 380, 145],
    ['fan', -267, 1050, 145],
  ]) {
    const origin = new T.Vector3(x, y, z).multiplyScalar(scale);
    const path = new T.BufferGeometry().setFromPoints([origin, origin]);
    const line = new T.Line(path, dash);
    line.userData = { origin, part };
    line.frustumCulled = false;
    guides.add(line);
  }
  let blueprint, width, height, lastFrame, previousShadow;
  renderer.shadowMap.autoUpdate = false;
  const emissions = [new T.Vector3(), new T.Vector3()];

  return function draw(progress, index, angle, wire, inspect, time = 0, pointer = 0, entrance = 1) {
    const frameKey = [
      progress,
      angle,
      wire,
      inspect,
      time,
      pointer,
      entrance,
      canvas.clientWidth,
      canvas.clientHeight,
    ].join(':');
    if (lastFrame === frameKey) return emissions;
    lastFrame = frameKey;
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      renderer.setSize(width, height, false);
    }
    if (!width || !height) return;
    const ease = (start, end) => T.MathUtils.smoothstep(progress, start, end);
    // A diagonal section passes through the machine during the first pull.
    // The same mesh transforms and cut plane drive the shaded and line passes.
    const scan = !inspect && progress > 0.035 && progress < 0.36;
    if ((wire || scan) && !blueprint) {
      blueprint = new T.Group();
      for (const group of model.children) blueprint.add(group.clone());
      makeBlueprint(blueprint, section);
      scene.add(blueprint);
    }
    section.normal.set(0.2, 1, 0.08).normalize();
    section.constant = scan ? -4 + 4.9 * ease(0.035, 0.21) - 4.9 * ease(0.21, 0.36) : wire ? 20 : -20;
    inverse.copy(section).negate();
    if (blueprint) blueprint.visible = wire || scan;
    model.visible = shadow.visible = !wire;
    if (previousShadow !== progress || scan) {
      renderer.shadowMap.needsUpdate = true;
      previousShadow = progress;
    }
    const phase = progress * 7.5 + time * 1.6;
    rotors.forEach((rotor, i) => {
      rotor.rotation.z = phase + i * 0.38;
      if (blueprint?.visible) blueprint.getObjectByName(rotor.name).rotation.z = rotor.rotation.z;
    });
    for (const [part, timing] of Object.entries(sequence)) {
      const offset = model.userData.parts[part].position;
      const t = ease(...timing);
      // Pull fastened covers away from the face before sliding them aside.
      offset.fromArray(travel[part]).multiplyScalar(scale * t);
      if (['panel', 'grille', 'topGrille', 'terminal'].includes(part)) {
        offset.z += Math.sin(t * Math.PI) * 0.52;
      }
      if (blueprint?.visible) blueprint.getObjectByName(part).position.copy(offset);
    }
    for (const line of guides.children) {
      const { origin, part } = line.userData;
      const end = origin.clone().add(model.userData.parts[part].position);
      line.geometry.attributes.position.setXYZ(1, end.x, end.y, end.z);
      line.geometry.attributes.position.needsUpdate = true;
      line.computeLineDistances();
    }
    dash.opacity = 0.76 * ease(0.1, 0.45);
    guides.visible = progress > 0.1 && !wire;
    const aspect = width / height;
    const azimuth = inspect
      ? 0.48 - 0.24 * ease(0.24, 0.68) + T.MathUtils.degToRad(angle)
      : 0.55 -
        0.72 * ease(0, 0.27) +
        0.56 * ease(0.27, 0.48) -
        0.32 * ease(0.48, 0.68) +
        0.39 * ease(0.68, 0.96) +
        pointer * 0.085 +
        (1 - entrance) * 0.48;
    const elevation = inspect
      ? 2.8
      : 2.1 + 2.7 * ease(0.12, 0.37) - 3.4 * ease(0.37, 0.65) + 2 * ease(0.65, 0.94);
    camera.position.set(10 * Math.sin(azimuth), 1.4 + elevation, 10 * Math.cos(azimuth));
    camera.lookAt(0, 1.4, 0);
    camera.updateMatrixWorld();
    frame.makeEmpty();
    for (const { group, box } of bounds) {
      projected.copy(box).translate(group.position).applyMatrix4(camera.matrixWorldInverse);
      frame.union(projected);
    }
    const half =
      (inspect ? 0.57 : 0.54 - 0.024 * Math.sin(progress * Math.PI) + 0.09 * (1 - entrance)) *
      Math.max(frame.max.y - frame.min.y, (frame.max.x - frame.min.x) / aspect);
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
    rim.position.z += 1.15;
    rim.intensity = 0.4 + 1.15 * ease(0.065, 0.4);
    key.position.x = -3.6 + 1.6 * Math.sin(progress * Math.PI * 2);
    renderer.render(scene, camera);
    location.project(camera);
    pin.hidden = inspect || width < 310;
    const anchor = ((location.x + 1) * width) / 2;
    const margin = width < 1040 ? 150 : 192;
    pin.classList.toggle('flip', anchor > width - margin || (anchor > margin && location.x < 0));
    pin.style.left = (location.x + 1) * 50 + '%';
    pin.style.top = (1 - location.y) * 50 + '%';
    if (pin.firstElementChild.textContent !== label) pin.firstElementChild.textContent = label;
    for (const [i, rotor] of rotors.entries()) {
      // Use the physical hub transform, not the DOM element's centre.
      emissions[i].copy(rotor.position).applyMatrix4(model.userData.parts.fan.matrixWorld).project(camera);
    }
    return emissions;
  };
}
