import * as THREE from 'three';
import {
  CAD_COLORS,
  makeCadCircle,
  makeCadLine,
  makeCadMesh,
  tagCadTree,
} from './cad.js';

const INK = new THREE.Color(CAD_COLORS.ink);
const NEON = new THREE.Color(CAD_COLORS.neon);
const clamp01 = (value) => Math.max(0, Math.min(1, value));

/** Reusable CAD outdoor unit. Front faces +Z. */
export function createHeatPump(label = 'HW') {
  const unit = new THREE.Group();
  unit.name = label;

  const body = makeCadMesh(new THREE.BoxGeometry(1.28, 1.76, .74), { opacity: .36 });
  body.position.y = .96;
  unit.add(body);

  for (const y of [.12, 1.82]) {
    const rail = makeCadMesh(new THREE.BoxGeometry(1.18, .07, .8), { opacity: .36 });
    rail.position.y = y;
    unit.add(rail);
  }

  const fan = new THREE.Group();
  fan.name = 'fan';
  fan.position.set(0, 1.08, .43);
  for (const radius of [.47, .4, .1]) fan.add(makeCadCircle(radius, { opacity: .36 }));

  const rotor = new THREE.Group();
  rotor.name = 'fanRotor';
  for (let i = 0; i < 5; i++) {
    const blade = makeCadLine([
      new THREE.Vector3(0, 0, .015),
      new THREE.Vector3(.065, .15, .015),
      new THREE.Vector3(-.018, .33, .015),
    ], { opacity: .36 });
    blade.rotation.z = i * Math.PI * 2 / 5;
    rotor.add(blade);
  }
  fan.add(rotor);
  unit.add(fan);

  const evaporator = new THREE.Group();
  evaporator.name = 'evaporator';
  for (let i = 0; i < 7; i++) {
    evaporator.add(makeCadLine([
      new THREE.Vector3(.28 + i * .072, .55, .405),
      new THREE.Vector3(.28 + i * .072, 1.02, .405),
    ], { opacity: .36 }));
  }
  unit.add(evaporator);

  const compressor = makeCadMesh(new THREE.BoxGeometry(.5, .44, .46), { opacity: .36 });
  compressor.name = 'compressor';
  compressor.position.set(0, .46, -.05);
  unit.add(compressor);

  const safetyLoop = makeCadLine([
    new THREE.Vector3(-.53, .18, .41),
    new THREE.Vector3(.53, .18, .41),
    new THREE.Vector3(.53, .72, .41),
    new THREE.Vector3(-.53, .72, .41),
  ], { closed: true, opacity: .36 });
  safetyLoop.name = 'safetyLoop';
  unit.add(safetyLoop);

  const compressorAnchor = new THREE.Object3D();
  compressorAnchor.name = 'compressorAnchor';
  compressorAnchor.position.set(0, .55, .25);
  unit.add(compressorAnchor);
  const safetyAnchor = new THREE.Object3D();
  safetyAnchor.name = 'safetyAnchor';
  safetyAnchor.position.set(.45, .72, .45);
  unit.add(safetyAnchor);

  return unit;
}

function createHouse() {
  const house = new THREE.Group();

  const floor = makeCadMesh(new THREE.BoxGeometry(7.4, .18, 5.6), { opacity: .15 });
  floor.position.y = .09;
  house.add(floor);

  for (const x of [-3.45, 3.45]) {
    for (const z of [-2.45, 2.45]) {
      const post = makeCadMesh(new THREE.BoxGeometry(.09, 3.4, .09), { opacity: .15 });
      post.position.set(x, 1.88, z);
      house.add(post);
    }
  }

  for (const y of [.28, 3.56]) {
    for (const z of [-2.45, 2.45]) {
      const beam = makeCadMesh(new THREE.BoxGeometry(7, .08, .08), { opacity: .15 });
      beam.position.set(0, y, z);
      house.add(beam);
    }
    for (const x of [-3.45, 3.45]) {
      const beam = makeCadMesh(new THREE.BoxGeometry(.08, .08, 5), { opacity: .15 });
      beam.position.set(x, y, 0);
      house.add(beam);
    }
  }

  const run = 3.75;
  const rise = 1.35;
  const slope = Math.hypot(run, rise);
  const angle = Math.atan2(rise, run);
  for (const side of [-1, 1]) {
    const panel = makeCadMesh(new THREE.BoxGeometry(slope + .18, .07, 5.7), { opacity: .15 });
    panel.position.set(side * run / 2, 3.6 + rise / 2, 0);
    panel.rotation.z = side * -angle;
    house.add(panel);
  }
  for (const z of [-2.82, 2.82]) {
    house.add(makeCadLine([
      new THREE.Vector3(-3.84, 3.6, z),
      new THREE.Vector3(0, 4.98, z),
      new THREE.Vector3(3.84, 3.6, z),
    ], { opacity: .15 }));
  }

  for (const x of [-.4, .42, 1.24, 2.06, 2.88]) {
    const mullion = makeCadMesh(new THREE.BoxGeometry(.045, 2.7, .06), { opacity: .15 });
    mullion.position.set(x, 1.65, 2.52);
    house.add(mullion);
  }
  const transom = makeCadMesh(new THREE.BoxGeometry(3.3, .05, .06), { opacity: .15 });
  transom.position.set(1.25, 2.95, 2.52);
  house.add(transom);

  const buffer = new THREE.Group();
  buffer.name = 'buffer';
  buffer.position.set(-1.85, 1.25, .15);
  buffer.add(makeCadMesh(new THREE.CylinderGeometry(.48, .48, 1.9, 28), { opacity: .36 }));
  for (const y of [-.72, .72]) {
    const band = makeCadCircle(.49, { opacity: .36 });
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    buffer.add(band);
  }
  const bufferAnchor = new THREE.Object3D();
  bufferAnchor.name = 'bufferAnchor';
  bufferAnchor.position.set(0, 1.05, 0);
  buffer.add(bufferAnchor);
  house.add(buffer);

  const hydraulic = new THREE.Group();
  hydraulic.name = 'hydraulic';
  hydraulic.position.set(-.95, 1.05, .15);
  hydraulic.add(makeCadMesh(new THREE.BoxGeometry(.65, .85, .45), { opacity: .36 }));
  const hydraulicAnchor = new THREE.Object3D();
  hydraulicAnchor.name = 'hydraulicAnchor';
  hydraulicAnchor.position.set(.3, .45, .15);
  hydraulic.add(hydraulicAnchor);
  house.add(hydraulic);

  const underfloor = new THREE.Group();
  underfloor.name = 'underfloor';
  const floorPoints = [];
  let reverse = false;
  for (let z = -1.6; z <= 1.61; z += .4) {
    floorPoints.push(new THREE.Vector3(reverse ? 2.75 : -2.75, .28, z));
    floorPoints.push(new THREE.Vector3(reverse ? -2.75 : 2.75, .28, z));
    reverse = !reverse;
  }
  const floorCurve = new THREE.CatmullRomCurve3(floorPoints, false, 'centripetal');
  underfloor.add(makeCadLine(floorCurve.getPoints(260), { opacity: .36 }));
  const underfloorAnchor = new THREE.Object3D();
  underfloorAnchor.name = 'underfloorAnchor';
  underfloorAnchor.position.set(.8, .35, 1.15);
  underfloor.add(underfloorAnchor);
  house.add(underfloor);

  const radiators = new THREE.Group();
  radiators.name = 'radiators';
  for (const [x, y, z, rotation] of [[-2.35, 1.35, 2.32, 0], [1.75, 1.25, -2.32, Math.PI]]) {
    const radiator = makeCadMesh(new THREE.BoxGeometry(1.45, .88, .09), { opacity: .36 });
    radiator.position.set(x, y, z);
    radiator.rotation.y = rotation;
    radiators.add(radiator);
    for (let fin = -.55; fin <= .55; fin += .22) {
      const line = makeCadLine([
        new THREE.Vector3(x + fin, y - .34, z + (rotation ? -.06 : .06)),
        new THREE.Vector3(x + fin, y + .34, z + (rotation ? -.06 : .06)),
      ], { opacity: .36 });
      radiators.add(line);
    }
  }
  const radiatorAnchor = new THREE.Object3D();
  radiatorAnchor.name = 'radiatorAnchor';
  radiatorAnchor.position.set(-2.35, 1.45, 2.15);
  radiators.add(radiatorAnchor);
  radiators.visible = false;
  house.add(radiators);

  const unit = createHeatPump('HW');
  unit.name = 'outdoorUnit';
  unit.position.set(4.1, 0, 1);
  unit.rotation.y = -.28;
  house.add(unit);

  const plinth = makeCadMesh(new THREE.BoxGeometry(1.65, .12, 1.05), { opacity: .15 });
  plinth.position.set(4.1, .06, 1);
  house.add(plinth);

  return {
    house,
    unit,
    underfloor,
    radiators,
    underfloorAnchor,
    radiatorAnchor,
  };
}

function createDatumGrid() {
  const points = [];
  for (const radius of [4, 7, 10, 14]) {
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * Math.PI * 2;
      const b = (i + 1) / 72 * Math.PI * 2;
      points.push(
        new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius),
        new THREE.Vector3(Math.cos(b) * radius, 0, Math.sin(b) * radius),
      );
    }
  }
  points.push(
    new THREE.Vector3(-16, 0, 0), new THREE.Vector3(16, 0, 0),
    new THREE.Vector3(0, 0, -16), new THREE.Vector3(0, 0, 16),
  );
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: CAD_COLORS.ink,
    transparent: true,
    opacity: .08,
    depthWrite: false,
    toneMapped: false,
  });
  return new THREE.LineSegments(geometry, material);
}

function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(.18, 'rgba(223,255,79,.95)');
  gradient.addColorStop(1, 'rgba(223,255,79,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
}

const SHOTS = [
  { position: [9.4, 5.4, 11.4], target: [3.6, 1.15, 1] },
  { position: [9.1, 5.1, 10.8], target: [3.9, 1.15, 1] },
  { position: [8.7, 4.8, 10.2], target: [3.8, .85, .8] },
  { position: [10.2, 5.8, 11.8], target: [-.8, 1.15, .35] },
  { position: [10.4, 5.8, 11.8], target: [-1.75, 1.25, .15] },
  { position: [11.2, 7.2, 13.2], target: [.1, .65, .65] },
  { position: [11.6, 7.6, 13.8], target: [.1, 1.1, .25] },
];
const ACTIVE_COMPONENTS = [
  ['fan', 'refrigerantCircuit'],
  ['evaporator', 'refrigerantCircuit'],
  ['compressor', 'refrigerantCircuit'],
  ['hydraulic', 'refrigerantCircuit'],
  ['buffer', 'hydronicCircuit'],
  ['emitter', 'hydronicCircuit'],
  ['emitter', 'hydronicCircuit'],
];

export function initHouseScene({ canvas, root, mobile = false, reduced = false }) {
  if (!canvas || !root) return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: mobile ? 'low-power' : 'high-performance',
    });
  } catch (error) {
    console.warn('3D scene unavailable:', error);
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.setClearColor(CAD_COLORS.void, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(CAD_COLORS.void, mobile ? .042 : .032);
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 120);
  camera.position.set(14, 9, 18);

  const { house, unit, underfloor, radiators, underfloorAnchor, radiatorAnchor } = createHouse();
  scene.add(house, createDatumGrid());

  const materialSet = new Set();
  function register(rootObject, component, level = 'hardware') {
    tagCadTree(rootObject, component, level);
    rootObject.traverse((object) => {
      if (object.userData.cadLine && object.material) materialSet.add(object.material);
    });
  }

  register(house, 'house', 'architecture');
  register(unit, 'body');
  register(unit.getObjectByName('fan'), 'fan');
  register(unit.getObjectByName('evaporator'), 'evaporator');
  register(unit.getObjectByName('compressor'), 'compressor');
  register(unit.getObjectByName('safetyLoop'), 'safety');
  register(house.getObjectByName('buffer'), 'buffer');
  register(house.getObjectByName('hydraulic'), 'hydraulic');
  register(underfloor, 'emitter');
  register(radiators, 'emitter');

  function setModeGroup(rootObject, modeGroup) {
    rootObject.traverse((object) => {
      if (object.userData.cadLine && object.material) object.material.userData.modeGroup = modeGroup;
    });
  }
  setModeGroup(underfloor, 'underfloor');
  setModeGroup(radiators, 'radiator');

  const modeOccluders = [];
  for (const [group, name] of [[underfloor, 'underfloor'], [radiators, 'radiator']]) {
    group.traverse((object) => {
      if (object.isMesh && object.material?.transparent) {
        object.material.userData.modeGroup = name;
        object.material.userData.restOpacity = object.material.opacity;
        modeOccluders.push(object.material);
      }
    });
  }

  const refrigerantCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4.1, 1.35, 1),
    new THREE.Vector3(3.4, 1.1, .5),
    new THREE.Vector3(2.1, .48, .15),
    new THREE.Vector3(-.95, 1.1, .15),
    new THREE.Vector3(2.2, .65, .6),
    new THREE.Vector3(4.1, .65, 1),
  ], true, 'centripetal');
  const hydronicCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.95, 1.1, .15),
    new THREE.Vector3(-1.85, 1.25, .15),
    new THREE.Vector3(-1.85, .55, .15),
    new THREE.Vector3(-.55, .28, 1.2),
    new THREE.Vector3(1.8, .28, 1.1),
    new THREE.Vector3(1.8, .75, -.8),
    new THREE.Vector3(-.95, .72, .15),
  ], true, 'centripetal');

  const circuitMaterials = [];
  for (const [curve, component] of [[refrigerantCurve, 'refrigerantCircuit'], [hydronicCurve, 'hydronicCircuit']]) {
    const line = makeCadLine(curve.getPoints(160), { opacity: .24 });
    line.userData.cadLine = true;
    line.material.userData.component = component;
    line.material.userData.level = 'hardware';
    scene.add(line);
    circuitMaterials.push(line.material);
    materialSet.add(line.material);
  }

  const flowCount = mobile ? 6 : 8;
  const flowGeometry = new THREE.BufferGeometry();
  const flowPositions = new Float32Array(flowCount * 3);
  flowGeometry.setAttribute('position', new THREE.BufferAttribute(flowPositions, 3));
  const flowMaterial = new THREE.PointsMaterial({
    color: CAD_COLORS.neon,
    size: mobile ? .12 : .1,
    map: createGlowTexture(),
    transparent: true,
    opacity: .88,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  scene.add(new THREE.Points(flowGeometry, flowMaterial));

  const anchors = {
    compressor: unit.getObjectByName('compressorAnchor'),
    safety: unit.getObjectByName('safetyAnchor'),
    hydraulic: house.getObjectByName('hydraulicAnchor'),
    buffer: house.getObjectByName('bufferAnchor'),
    emitter: underfloorAnchor,
  };
  const callouts = [...root.querySelectorAll('.scene-callout')];
  const calloutSteps = {
    compressor: [2, 3],
    safety: [0, 1, 2, 3],
    hydraulic: [3, 4, 5, 6],
    buffer: [4, 5, 6],
    emitter: [5, 6],
  };

  let progress = reduced ? 1 : 0;
  let heatStep = 0;
  let buildingMode = 'neubau';
  let modeMix = 1;
  let visible = true;
  let raf = 0;
  let pointerX = 0;
  let pointerY = 0;
  const target = new THREE.Vector3(.4, 1.4, .2);
  const desiredPosition = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const anchorPosition = new THREE.Vector3();
  const fanRotor = unit.getObjectByName('fanRotor');

  function updateCallouts() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    for (const element of callouts) {
      const name = element.dataset.callout;
      const anchor = name === 'emitter' && buildingMode === 'altbau' ? radiatorAnchor : anchors[name];
      if (!anchor || !calloutSteps[name]?.includes(heatStep)) {
        element.style.opacity = '0';
        continue;
      }
      anchor.getWorldPosition(anchorPosition);
      projected.copy(anchorPosition).project(camera);
      const x = (projected.x * .5 + .5) * width;
      const y = (-projected.y * .5 + .5) * height;
      const onScreen = projected.z > -1 && projected.z < 1 && x > 8 && x < width - 8 && y > 8 && y < height - 8;
      element.style.opacity = onScreen ? '1' : '0';
      element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      element.classList.toggle('is-flipped', x > width * .64);
    }
  }

  function updateVisuals(instant = false) {
    const activeComponents = ACTIVE_COMPONENTS[heatStep] || [];
    for (const material of materialSet) {
      const level = material.userData.level || 'hardware';
      const component = material.userData.component;
      const active = activeComponents.includes(component);
      let opacity = level === 'architecture' ? .15 : (material.userData.baseOpacity ?? .36);
      if (level !== 'architecture' && !active) opacity = Math.min(opacity, .18);
      if (active) opacity = .95;
      if (material.userData.modeGroup === 'underfloor') opacity *= modeMix;
      if (material.userData.modeGroup === 'radiator') opacity *= 1 - modeMix;
      const color = active ? NEON : INK;
      if (instant) {
        material.opacity = opacity;
        material.color.copy(color);
      } else {
        material.opacity += (opacity - material.opacity) * .06;
        material.color.lerp(color, .06);
      }
    }
    for (const material of modeOccluders) {
      const factor = material.userData.modeGroup === 'underfloor' ? modeMix : 1 - modeMix;
      material.opacity = material.userData.restOpacity * factor;
    }
  }

  function render(time = 0) {
    const targetMode = buildingMode === 'neubau' ? 1 : 0;
    modeMix = reduced ? targetMode : modeMix + (targetMode - modeMix) * .06;
    underfloor.visible = modeMix > .015;
    radiators.visible = modeMix < .985;

    const shot = SHOTS[heatStep] || SHOTS[0];
    desiredPosition.fromArray(shot.position);
    desiredTarget.fromArray(shot.target);
    desiredPosition.x += pointerX * .34;
    desiredPosition.y += pointerY * .2 + (progress - .5) * .25;
    if (reduced) {
      camera.position.copy(desiredPosition);
      target.copy(desiredTarget);
    } else {
      camera.position.lerp(desiredPosition, .05);
      target.lerp(desiredTarget, .05);
    }
    camera.lookAt(target);
    camera.updateMatrixWorld();

    if (fanRotor) fanRotor.rotation.z = reduced ? 0 : time * .00016;
    updateVisuals(reduced);

    const curve = heatStep <= 3 ? refrigerantCurve : hydronicCurve;
    for (let i = 0; i < flowCount; i++) {
      const t = (i / flowCount + time * .000026) % 1;
      const point = curve.getPoint(t);
      flowPositions[i * 3] = point.x;
      flowPositions[i * 3 + 1] = point.y;
      flowPositions[i * 3 + 2] = point.z;
    }
    flowGeometry.attributes.position.needsUpdate = true;
    updateCallouts();
    renderer.render(scene, camera);
  }

  function frame(time) {
    raf = 0;
    if (!visible || reduced) return;
    render(time);
    raf = requestAnimationFrame(frame);
  }

  function syncPlayback() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && !reduced) raf = requestAnimationFrame(frame);
    else render(performance.now());
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render(performance.now());
  }

  function onPointerMove(event) {
    if (reduced || event.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / rect.width - .5) * 2;
    pointerY = -((event.clientY - rect.top) / rect.height - .5) * 2;
  }
  function onPointerLeave() {
    pointerX = 0;
    pointerY = 0;
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }, { rootMargin: '100% 0px' });
  visibility.observe(root);
  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
  resize();
  syncPlayback();

  return {
    setProgress(value) {
      progress = clamp01(value);
      if (reduced) render(0);
    },
    setHeatStep(value) {
      heatStep = Math.max(0, Math.min(6, value));
      if (reduced) render(0);
    },
    setBuildingMode(value) {
      buildingMode = value === 'altbau' ? 'altbau' : 'neubau';
      if (reduced) render(0);
    },
    renderOnce() { render(performance.now()); },
    dispose() {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      visibility.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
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
          });
        }
      });
      geometries.forEach((geometry) => geometry.dispose());
      textures.forEach((texture) => texture.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
    },
  };
}
