import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const signal = 0x4fe08f;

function standard(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: .72, metalness: .12, ...options });
}

function box(parent, size, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

/** Reusable conceptual HW outdoor unit. Front faces +Z. */
export function createHeatPump(label = 'HW') {
  const unit = new THREE.Group();
  unit.name = label;
  const bodyMat = standard(0x23332c, { metalness: .55, roughness: .4 });
  const darkMat = standard(0x101713, { metalness: .35, roughness: .6 });
  const edgeMat = standard(0x60746a, { metalness: .7, roughness: .34 });
  const greenMat = new THREE.MeshStandardMaterial({
    color: signal, emissive: signal, emissiveIntensity: .35, metalness: .35, roughness: .45,
  });

  box(unit, [1.28, 1.76, .74], [0, .96, 0], bodyMat);
  box(unit, [1.18, .07, .8], [0, 1.82, 0], edgeMat);
  box(unit, [1.18, .08, .8], [0, .12, 0], darkMat);

  const fanWell = new THREE.Mesh(new THREE.CylinderGeometry(.46, .46, .055, 48), darkMat);
  fanWell.rotation.x = Math.PI / 2;
  fanWell.position.set(0, 1.08, .4);
  unit.add(fanWell);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(.47, .025, 8, 48), edgeMat);
  ring.position.set(0, 1.08, .435);
  unit.add(ring);

  for (let i = 0; i < 5; i++) {
    const blade = box(unit, [.09, .37, .025], [0, 1.24, .45], edgeMat);
    blade.geometry.translate(0, -.15, 0);
    blade.rotation.z = i * Math.PI * 2 / 5;
  }
  const hub = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), greenMat);
  hub.position.set(0, 1.08, .48);
  unit.add(hub);

  for (let i = 0; i < 6; i++) {
    box(unit, [.035, .5, .025], [.34 + i * .065, .77, .405], edgeMat);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#173c2b';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#4fe08f';
  ctx.fillRect(0, 0, 18, 96);
  ctx.fillStyle = '#eef5ef';
  ctx.font = '42px Cascadia Mono, Consolas, monospace';
  ctx.fillText(label, 42, 59);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const nameplate = new THREE.Mesh(
    new THREE.PlaneGeometry(.58, .22),
    new THREE.MeshBasicMaterial({ map: texture }),
  );
  nameplate.position.set(.27, .34, .386);
  unit.add(nameplate);
  return unit;
}

function makeRoof(width, depth, rise, material) {
  const group = new THREE.Group();
  const run = width / 2;
  const slope = Math.hypot(run, rise);
  const angle = Math.atan2(rise, run);
  const left = box(group, [slope + .24, .16, depth + .35], [-run / 2, rise / 2, 0], material);
  left.rotation.z = angle;
  const right = box(group, [slope + .24, .16, depth + .35], [run / 2, rise / 2, 0], material);
  right.rotation.z = -angle;
  const shape = new THREE.Shape();
  shape.moveTo(-run, 0);
  shape.lineTo(run, 0);
  shape.lineTo(0, rise);
  shape.closePath();
  const gable = new THREE.ShapeGeometry(shape);
  for (const z of [-depth / 2, depth / 2]) {
    const mesh = new THREE.Mesh(gable, material);
    mesh.position.set(0, 0, z);
    if (z > 0) mesh.rotation.y = Math.PI;
    group.add(mesh);
  }
  return group;
}

function createHouse() {
  const house = new THREE.Group();
  const shellMaterials = [];
  const timber = standard(0x1a2821, { roughness: .88 });
  const darkTimber = standard(0x101a16, { roughness: .9 });
  const slate = standard(0x263238, { metalness: .28, roughness: .62 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x8ea99c, metalness: .1, roughness: .12, transmission: .18,
    transparent: true, opacity: .36, depthWrite: false,
  });
  glass.userData.noDepthWrite = true;
  glass.userData.noWireframe = true;
  shellMaterials.push(timber, darkTimber, slate, glass);

  box(house, [7.4, .28, 5.6], [0, .14, 0], slate);
  box(house, [7, 3.4, 5], [0, 1.95, 0], timber);
  for (let y = .38; y < 3.55; y += .24) {
    box(house, [7.06, .025, .045], [0, y, 2.52], darkTimber);
    box(house, [.045, .025, 5.06], [-3.52, y, 0], darkTimber);
    box(house, [.045, .025, 5.06], [3.52, y, 0], darkTimber);
  }

  const roof = makeRoof(7.7, 5.7, 1.45, darkTimber);
  roof.position.y = 3.65;
  house.add(roof);

  const glassFront = box(house, [3.25, 2.65, .06], [1.25, 1.65, 2.54], glass);
  const mullionMat = standard(0x33453d, { metalness: .7 });
  for (const x of [-.4, .42, 1.24, 2.06, 2.88]) box(house, [.055, 2.7, .09], [x, 1.65, 2.59], mullionMat);
  box(house, [3.3, .06, .09], [1.25, 2.95, 2.59], mullionMat);

  const interior = box(house, [2.9, 2.35, .08], [1.25, 1.55, .3], new THREE.MeshStandardMaterial({
    color: 0xcad8c9, emissive: 0xa9c8a6, emissiveIntensity: .6,
  }));
  const interiorLight = new THREE.PointLight(0xd9ead2, 18, 10, 2);
  interiorLight.position.set(1.2, 2.2, 1.4);
  house.add(interiorLight);

  // Technical components, revealed in X-ray mode.
  const buffer = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, 1.9, 28), standard(0x9aaca0, { metalness: .55, roughness: .35 }));
  buffer.position.set(-1.85, 1.25, .15);
  house.add(buffer);
  const bufferBand = new THREE.Mesh(new THREE.TorusGeometry(.49, .025, 8, 32), standard(signal));
  bufferBand.rotation.x = Math.PI / 2;
  bufferBand.position.copy(buffer.position);
  buffer.add(bufferBand);

  const loopMaterial = new THREE.MeshStandardMaterial({
    color: signal, emissive: signal, emissiveIntensity: 2.2,
    transparent: true, opacity: 0,
  });
  const coldMaterial = new THREE.MeshStandardMaterial({
    color: 0x77b8c6, emissive: 0x4d9aaa, emissiveIntensity: 1.6,
    transparent: true, opacity: 0,
  });
  const loopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4, .65, 1), new THREE.Vector3(3.2, .45, .4),
    new THREE.Vector3(-1.85, .55, .15), new THREE.Vector3(-1.85, 2.1, .15),
    new THREE.Vector3(-.7, .28, 1.2), new THREE.Vector3(1.8, .28, 1.1),
  ]);
  const loop = new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 120, .045, 8, false), loopMaterial);
  house.add(loop);
  const coldCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4, 1.25, .7), new THREE.Vector3(3.3, .9, .2),
    new THREE.Vector3(-1.85, .85, -.1), new THREE.Vector3(-.8, .25, -.8),
  ]);
  house.add(new THREE.Mesh(new THREE.TubeGeometry(coldCurve, 80, .035, 8, false), coldMaterial));

  const floorMaterial = new THREE.MeshStandardMaterial({
    color: signal, emissive: signal, emissiveIntensity: 1.5,
    transparent: true, opacity: 0,
  });
  for (let z = -1.6; z <= 1.6; z += .4) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.8, .34, z), new THREE.Vector3(-1.2, .34, z),
      new THREE.Vector3(.4, .34, z), new THREE.Vector3(2.7, .34, z),
    ]);
    house.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, .018, 6, false), floorMaterial));
  }

  const unit = createHeatPump('HW');
  unit.position.set(4.1, 0, 1);
  unit.rotation.y = -.28;
  house.add(unit);
  box(house, [1.65, .14, 1.05], [4.1, .07, 1], slate);

  return { house, shellMaterials, loopMaterial, coldMaterial, floorMaterial, loopCurve, unit };
}

function createTrees(scene, count) {
  const trunkGeo = new THREE.CylinderGeometry(.08, .13, 1.3, 6);
  const crownGeo = new THREE.ConeGeometry(1, 2.7, 7);
  const trunkMat = standard(0x263229);
  const crownMat = standard(0x10291d, { roughness: .95 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, count);
  const dummy = new THREE.Object3D();
  let seed = 41;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 10 + random() * 23;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const scale = .7 + random() * 1.35;
    dummy.position.set(x, .65 * scale, z);
    dummy.scale.setScalar(scale);
    dummy.rotation.y = random() * Math.PI;
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.y = (1.3 + 1.15) * scale;
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
  }
  scene.add(trunks, crowns);
}

function createDust(scene, count) {
  const positions = new Float32Array(count * 3);
  let seed = 73;
  for (let i = 0; i < count; i++) {
    seed = (seed * 16807) % 2147483647;
    positions[i * 3] = ((seed / 2147483647) - .5) * 34;
    seed = (seed * 16807) % 2147483647;
    positions[i * 3 + 1] = (seed / 2147483647) * 10;
    seed = (seed * 16807) % 2147483647;
    positions[i * 3 + 2] = ((seed / 2147483647) - .5) * 28;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xc8e1d1, size: .025, transparent: true, opacity: .45, depthWrite: false,
  }));
  scene.add(points);
}

const clamp01 = (n) => Math.max(0, Math.min(1, n));
const smooth = (a, b, n) => {
  const x = clamp01((n - a) / (b - a));
  return x * x * (3 - 2 * x);
};

export function initHouseScene({ canvas, root, mobile = false, reduced = false }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas, antialias: !mobile, alpha: true,
      powerPreference: mobile ? 'low-power' : 'high-performance',
    });
  } catch (error) {
    console.warn('3D scene unavailable:', error);
    return null;
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07130e, mobile ? .042 : .032);
  const camera = new THREE.PerspectiveCamera(39, 1, .1, 110);
  const maxRatio = mobile ? 1.25 : 1.75;
  renderer.setPixelRatio(Math.min(devicePixelRatio, maxRatio));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const hemi = new THREE.HemisphereLight(0xc9ded2, 0x0a1610, 1.65);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xe2eee5, 3.1);
  sun.position.set(-8, 14, 8);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x6fb693, 1.6);
  rim.position.set(8, 6, -10);
  scene.add(rim);

  const terrain = new THREE.Mesh(new THREE.CircleGeometry(38, 64), standard(0x0c1d14, { roughness: 1 }));
  terrain.rotation.x = -Math.PI / 2;
  scene.add(terrain);

  const { house, shellMaterials, loopMaterial, coldMaterial, floorMaterial, loopCurve, unit } = createHouse();
  scene.add(house);
  createTrees(scene, mobile ? 28 : 62);
  createDust(scene, mobile ? 80 : 220);

  const shaftMaterial = new THREE.MeshBasicMaterial({
    color: 0xb8d9c4, transparent: true, opacity: .035,
    side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  for (const [x, z, height] of [[-7, -5, 13], [3, -9, 15], [9, -3, 11]]) {
    const shaft = new THREE.Mesh(new THREE.ConeGeometry(3.2, height, 28, 1, true), shaftMaterial);
    shaft.position.set(x, height / 2 - .3, z);
    shaft.rotation.z = -.18;
    scene.add(shaft);
  }

  const flowCount = mobile ? 32 : 72;
  const flowGeometry = new THREE.BufferGeometry();
  const flowPositions = new Float32Array(flowCount * 3);
  flowGeometry.setAttribute('position', new THREE.BufferAttribute(flowPositions, 3));
  const flowMaterial = new THREE.PointsMaterial({
    color: 0xb7ffd8, size: mobile ? .08 : .06,
    transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const flow = new THREE.Points(flowGeometry, flowMaterial);
  scene.add(flow);

  let composer = null;
  let bloom = null;
  if (!mobile && !reduced) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(canvas.clientWidth, canvas.clientHeight), .58, .62, .78);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  const cameraCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(15, 9.2, 19),
    new THREE.Vector3(10.5, 6.3, 13.5),
    new THREE.Vector3(7.4, 4.3, 9.2),
    new THREE.Vector3(6.2, 3.4, 7.6),
  ]);
  const targetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.7, 0),
    new THREE.Vector3(.3, 1.6, .2),
    new THREE.Vector3(.8, 1.4, .4),
    new THREE.Vector3(1.0, 1.2, .2),
  ]);
  let progress = reduced ? 1 : 0;
  let heatStep = 0;
  let visible = true;
  let raf = 0;
  let lastTime = 0;
  let frameAccumulator = 0;
  let fps = 60;
  let fpsFrames = 0;
  let fpsStart = 0;
  const fpsWarmupUntil = performance.now() + 3000;
  let lowWindows = 0;
  let degraded = false;
  const labels = [...root.querySelectorAll('.scene-label')];
  let renderCost = 0;

  function setLabel(index, opacity) {
    const label = labels[index];
    if (!label) return;
    label.style.opacity = String(opacity);
    label.style.transform = `translateY(${(1 - opacity) * 8}px)`;
  }

  function render(time = 0) {
    const renderStarted = performance.now();
    const p = clamp01(progress);
    const xray = smooth(.47, .66, p);
    const cameraP = smooth(0, .9, p);
    camera.position.copy(cameraCurve.getPoint(cameraP));
    const target = targetCurve.getPoint(cameraP);
    if (xray > .5 && heatStep === 0) target.lerp(new THREE.Vector3(4, 1, 1), .35 * xray);
    if (xray > .5 && heatStep === 1) target.lerp(new THREE.Vector3(-1.8, 1.2, .2), .45 * xray);
    if (xray > .5 && heatStep === 2) target.lerp(new THREE.Vector3(4, 1.1, .8), .5 * xray);
    if (xray > .5 && heatStep === 3) target.lerp(new THREE.Vector3(0, .6, .7), .4 * xray);
    camera.lookAt(target);

    for (const material of shellMaterials) {
      material.transparent = true;
      material.opacity = 1 - xray * .9;
      material.depthWrite = material.userData.noDepthWrite ? false : xray < .35;
      const nextWireframe = material.userData.noWireframe ? false : xray > .72;
      if (material.wireframe !== nextWireframe) {
        material.wireframe = nextWireframe;
        material.needsUpdate = true;
      }
    }
    loopMaterial.opacity = xray;
    coldMaterial.opacity = xray * .88;
    floorMaterial.opacity = xray * .9;
    flowMaterial.opacity = xray * .95;
    flowMaterial.size = .045 + xray * .035;

    if (xray > .01) {
      for (let i = 0; i < flowCount; i++) {
        const t = (i / flowCount + time * .00007) % 1;
        const point = loopCurve.getPoint(t);
        flowPositions[i * 3] = point.x;
        flowPositions[i * 3 + 1] = point.y;
        flowPositions[i * 3 + 2] = point.z;
      }
      flowGeometry.attributes.position.needsUpdate = true;
    }
    unit.rotation.y = -.28 + Math.sin(time * .00025) * .025;
    setLabel(0, smooth(.12, .22, p) * (1 - smooth(.52, .62, p)));
    setLabel(1, smooth(.56, .66, p));
    setLabel(2, smooth(.62, .72, p));

    if (composer) composer.render();
    else renderer.render(scene, camera);

    renderCost = renderCost * .94 + (performance.now() - renderStarted) * .06;
    fpsFrames++;
    const now = performance.now();
    if (now < fpsWarmupUntil) return;
    if (!fpsStart) {
      fpsStart = now;
      fpsFrames = 0;
    }
    const elapsed = now - fpsStart;
    if (elapsed > 2500) {
      fps = Math.round(fpsFrames * 1000 / elapsed);
      fpsFrames = 0;
      fpsStart = now;
      lowWindows = fps < 52 ? lowWindows + 1 : 0;
      if (!degraded && lowWindows >= 1) {
        degraded = true;
        if (bloom) {
          bloom.enabled = false;
          composer.removePass(bloom);
        }
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1));
      }
    }
  }

  function frame(time) {
    raf = requestAnimationFrame(frame);
    if (!visible && !reduced) {
      lastTime = time;
      return;
    }
    if (!lastTime) lastTime = time;
    frameAccumulator += Math.min(100, time - lastTime);
    lastTime = time;
    if (frameAccumulator < 1000 / 60) return;
    frameAccumulator %= 1000 / 60;
    render(time);
  }
  if (reduced) render(0);
  else raf = requestAnimationFrame(frame);

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    if (composer) composer.setSize(width, height);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) render(performance.now());
  }, { rootMargin: '100% 0px' });
  visibility.observe(root);

  return {
    setProgress(value) {
      progress = value;
      if (reduced) render(0);
    },
    setHeatStep(value) {
      heatStep = value;
      if (reduced) render(0);
    },
    get fps() { return fps; },
    get degraded() { return degraded; },
    get renderMs() { return renderCost; },
    renderOnce() { render(performance.now()); },
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      visibility.disconnect();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if (material.map) material.map.dispose();
            material.dispose();
          });
        }
      });
      if (composer) composer.dispose();
      renderer.dispose();
    },
  };
}
