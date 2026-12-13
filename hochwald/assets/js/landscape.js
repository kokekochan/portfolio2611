import * as T from 'three';
import { houseModel } from './house.js';

function texture(w, h, paint) {
  const plate = document.createElement('canvas');
  plate.width = w;
  plate.height = h;
  paint(plate.getContext('2d'), w, h);
  const texture = new T.CanvasTexture(plate);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
function fir(random) {
  return texture(384, 1024, (ctx, w, h) => {
    ctx.fillStyle = ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 6, h);
    ctx.lineTo(w / 2, 4);
    ctx.lineTo(w / 2 + 6, h);
    ctx.fill();
    function twig(x, y, l, a, depth) {
      const u = x + l * Math.cos(a),
        v = y + l * Math.sin(a);
      ctx.lineWidth = Math.max(0.85, l * 0.028);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.stroke();
      if (!depth) return;
      const count = depth === 3 ? 14 : 7;
      for (let i = 0; i < count; i++) {
        const f = (i + random()) / count;
        twig(
          x + (u - x) * f,
          y + (v - y) * f,
          l * (0.16 + 0.2 * random()) * (1 - f * 0.68) + 1.2,
          a + (random() - 0.55) * 1.78 - (a < 1 ? 0.29 : -0.29),
          depth - 1,
        );
      }
    }
    for (let j = 0; j < 93; j++) {
      const y = 15 + j * 9.5 + random() * 11;
      const width = 8 + 185 * (y / h) ** 0.87;
      for (const side of [-1, 1]) {
        let a = (random() - 0.42) * 0.62 + (0.4 * y) / h;
        twig(w / 2, y, width * (0.31 + 0.69 * random()), side === 1 ? a : Math.PI - a, 3);
      }
    }
  });
}
function horizon(random) {
  return texture(2048, 1024, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    for (const [t, col] of [
      [0, '#1c3846'],
      [0.48, '#65858b'],
      [0.76, '#ebb58b'],
      [1, '#e1d1b3'],
    ])
      sky.addColorStop(t, col);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const sun = ctx.createRadialGradient(w * 0.52, h * 0.39, 0, w * 0.52, h * 0.39, w * 0.33);
    sun.addColorStop(0, '#ffdea8d9');
    sun.addColorStop(1, '#ffde9a00');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ['#7b8785', '#596e70', '#3c555a', '#2a4045'][i];
      ctx.beginPath();
      ctx.moveTo(0, h);
      let drift = 0;
      for (let j = 0; j <= w; j++) {
        drift = drift * 0.987 + (random() - 0.5) * 3;
        const t = j / w;
        const y =
          0.38 +
          i * 0.065 +
          0.045 * Math.sin(t * 7 + i * 2) +
          0.026 * Math.cos(t * 18 + i) +
          0.009 * Math.sin(t * 54) +
          drift / h;
        ctx.lineTo(j, h * y - random() * (4 + i * 4));
      }
      ctx.lineTo(w, h);
      ctx.fill();
    }
    for (let i = 0; i < 350; i++) {
      ctx.fillStyle = 'rgba(242,240,217,' + random() * 0.43 + ')';
      ctx.fillRect(random() * w, random() * h * 0.28, random() * 2, 1.1);
    }
  });
}
const spots = [
  [3.55, 0, 4.14],
  [-6.58, 0, 1.94],
  [5.3, 0, 10.77],
];
const bedroom = new T.Vector3(3.43, 4.6, 3.37);
export function createLandscape(film = false) {
  const model = houseModel();
  const { root, collection, random } = model;
  const scene = new T.Scene();
  scene.add(root);
  const ground = collection(scene);
  const grass = [film ? 0x224038 : 0xa5ad7f, 0x152729];
  ground.box(grass, 0, -0.17, 3, film ? 130 : 18, 0.34, film ? 130 : 19);
  const blade = new T.BufferGeometry();
  blade.setAttribute('position', new T.Float32BufferAttribute([-0.52, 0, 0, 0.52, 0, 0, 0.63, 1, 0.28], 3));
  blade.computeVertexNormals();
  const brush = [
    [film ? 0x2d4439 : 0x798351, 0x213031],
    [film ? 0x3f4a36 : 0xb6b680, 0x233434],
    [film ? 0x364837 : 0x939563, 0x102124],
  ];
  for (let i = 0; i < (film ? 25500 : 3700); i++) {
    const x = (random() - 0.5) * (film ? 34 : 18),
      z = random() * (film ? 22 : 19) - 6.5;
    if (
      (Math.abs(x) < 5.35 && z < 3.36 && z > -3.46) ||
      (z < 5.4 && x < 1.6 && x > -5.7 && z > 2.9) ||
      (x > -2.41 && x < 0.49 && z > 5.3 && z < 10.7)
    )
      continue;
    const h = (0.24 + 0.23 * Math.cos(x * 1.38 + z * 0.87) ** 4) * (0.28 + random()) * (film ? 1.26 : 0.7);
    ground.add(
      blade,
      brush[i % 3],
      x,
      0,
      z,
      0.027,
      h * 0.77,
      0.09,
      0,
      random() * Math.PI * 2,
      0,
      0.5 + random(),
    );
  }
  if (!film) {
    ground.box([0x998466, 0x162529], 0, -0.45, 3, 18.05, 0.26, 19.05);
    ground.box([0xcfbfa4, 0x34464b], 0, -0.66, 3, 18.06, 0.22, 19.06);
  }
  ground.done();
  const firMap = fir(random);
  const foliage = new T.MeshBasicMaterial({ map: firMap, alphaTest: 0.32, side: T.DoubleSide });
  const plane = new T.PlaneGeometry(1, 1);
  plane.translate(0, 0.5, 0);
  const transforms = [];
  function tree(x, z, h) {
    for (const angle of [0, Math.PI * 0.5]) {
      const matrix = new T.Matrix4().makeRotationY(angle + 0.26);
      matrix.scale(new T.Vector3(h * 0.36, h * (0.96 + random() * 0.08), 1)).setPosition(x, -0.03, z);
      transforms.push(matrix);
    }
  }
  if (film) {
    scene.background = horizon(random);
    scene.fog = new T.FogExp2(0x68828b, 0.014);
    for (let i = 0; i < 55; i++) {
      const x = (random() - 0.5) * 88;
      tree(x, -9 - random() * 26, 5 + random() * 13);
    }
    for (let i = 0; i < 18; i++) tree(8 + random() * 9, random() * 25 - 12, 7 + random() * 12);
    for (const [x, z, h] of [
      [-13, -8, 22],
      [-12, 1, 16],
      [-16, 6, 16],
      [-14, 9, 16],
      [-14, 12, 16],
      [-12.05, 16, 14],
      [4, 14, 19],
      [7, 10, 14],
      [6, 17, 14],
      [-17, 14, 19],
    ])
      tree(x, z, h);
  } else {
    for (const [x, z, h] of [
      [-7.6, -4.5, 8.5],
      [-5.7, -5, 5],
      [6.7, -4.8, 8.4],
      [7.75, -0.7, 6.6],
      [7.8, 5, 4.3],
      [-7.6, 9, 4.15],
    ])
      tree(x, z, h);
  }
  const grove = new T.InstancedMesh(plane, foliage, transforms.length);
  transforms.forEach((m, i) => grove.setMatrixAt(i, m));
  scene.add(grove);
  // Contact shadows, warm spill from the glazing, path lights.
  function feather(power) {
    return texture(128, 128, (c, w, h) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (let i = 0; i <= 10; i++)
        g.addColorStop(i / 10, 'rgba(255,255,255,' + Math.pow(1 - i / 10, power) + ')');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    });
  }
  const soft = feather(1.38);
  const shadow = new T.MeshBasicMaterial({
    map: soft,
    color: 0x101514,
    transparent: true,
    opacity: 0.77,
    depthWrite: false,
  });
  const spill = new T.MeshBasicMaterial({
    map: soft,
    color: 0xff9a41,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const patch = new T.PlaneGeometry(1, 1);
  function oval(x, y, z, w, d, mat, parent = scene) {
    const m = new T.Mesh(patch, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.scale.set(w, d, 1);
    parent.add(m);
  }
  oval(0, 0.012, 0, 17.4, 12.6, shadow);
  oval(-3, 0.014, -1, 12, 10, shadow);
  oval(0, 0.018, 0, 3.5, 1.85, shadow, model.pump);
  oval(-2, 0.248, 3.27, 8.2, 5.6, spill);
  oval(-1, 0.03, 5.1, 10, 5.4, spill);
  const wash = new T.MeshBasicMaterial({
    map: soft,
    color: 0xff9a41,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.46,
  });
  const windows = new T.Group();
  scene.add(windows);
  for (const x of [1.48, 4.91]) {
    const cone = new T.Mesh(patch, wash);
    cone.position.set(x, 1.9, 3.453);
    cone.scale.set(1.63, 2.4, 1);
    windows.add(cone);
  }
  const glow = new T.MeshBasicMaterial({
    map: soft,
    color: 0xff8a30,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  for (const [x, y, w] of [
    [-2, 1.6, 10],
    [-3.67, 4.4, 5.5],
    [3.38, 4.4, 5.5],
  ]) {
    const glowPlane = new T.Mesh(patch, glow);
    glowPlane.position.set(x, y, 3.48);
    glowPlane.scale.set(w, 4.7, 1);
    windows.add(glowPlane);
  }
  // Reflections of the opposite tree line sit on the glass in front of the interior.
  const reflection = texture(1024, 512, (c, w, h) => {
    c.fillStyle = '#374952';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 17; i++) {
      const height = 190 + random() * 352;
      c.drawImage(firMap.image, i * 65 - 70, h - height, 170, height);
    }
  });
  const glazing = new T.MeshBasicMaterial({
    map: reflection,
    color: 0x91b3c0,
    transparent: true,
    depthWrite: false,
  });
  for (const [x, y, w] of [
    [-2, 1.56, 6.52],
    [-3.59, 4.45, 3.3],
    [3.43, 4.45, 2.85],
  ]) {
    const pane = new T.Mesh(patch, glazing);
    pane.position.set(x, y, 3.17);
    pane.scale.set(w, 2.48, 1);
    scene.add(pane);
  }
  oval(-5, 0.014, 1.5, 5.3, 5.9, spill);
  for (let i = 0; i < transforms.length; i += 2) {
    const p = transforms[i].elements;
    if (!film || p[14] > -20) oval(p[12], 0.013, p[14], film ? 13 : 4, film ? 11 : 3.3, shadow);
  }
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1]) oval(-1 + s * 1.7, 0.068, 6 + i * 1.72, 1.7, 1.9, spill);
  const sky = new T.Color();
  const daylight = new T.Color(0xece7dd),
    evening = new T.Color(0x192f3b);
  const leaf = new T.Color(film ? 0x192f30 : 0x475845),
    dark = new T.Color(0x0b1c20);
  const position = new T.Vector3();
  const pumpAnchor = new T.Vector3();
  const camera = film
    ? new T.PerspectiveCamera(42, 1, 0.12, 135)
    : new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
  const target = new T.Vector3(0, 2.52, 2.8);
  const original = spots.map((s) => new T.Vector3(...s));
  function draw(
    renderer,
    {
      aspect,
      angle = -0.48,
      night = 0,
      place = 0,
      from = 0,
      mix = 1,
      elevation = 0.46,
      distance = 23,
      aim = 3.45,
      shift = 0.2,
    },
  ) {
    model.light.value = night;
    windows.visible = night > 0;
    glow.opacity = 0.19 * night;
    wash.opacity = 0.48 * night;
    glazing.opacity = 0.44 - 0.34 * night;
    model.halo.opacity = night * 0.86;
    spill.opacity = night * 0.85;
    foliage.color.lerpColors(leaf, dark, night);
    // Carry the unit clear of the corner during the change to the side wall.
    if ((place === 1 || from === 1) && place !== from) {
      const corner = new T.Vector3(-6.58, 0, 4.24);
      const turn = from === 1 ? 0.26 : 0.74;
      if (mix < turn) model.pump.position.lerpVectors(original[from], corner, mix / turn);
      else model.pump.position.lerpVectors(corner, original[place], (mix - turn) / (1 - turn));
    } else model.pump.position.lerpVectors(original[from], original[place], mix);
    model.pump.rotation.y = T.MathUtils.lerp(
      from === 1 ? -Math.PI / 2 : 0,
      place === 1 ? -Math.PI / 2 : 0,
      mix,
    );
    if (film) {
      camera.aspect = aspect;
      camera.position.set(Math.sin(angle) * distance, elevation, Math.cos(angle) * distance);
      camera.lookAt(0, aim, 0);
      camera.setViewOffset(1000, 1000, -1000 * shift, 0, 1000, 1000);
      camera.aspect = aspect;
    } else {
      scene.background = sky.lerpColors(daylight, evening, night);
      const half = Math.max(8.7, 14.4 / aspect);
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.bottom = -half;
      camera.top = half;
      camera.position
        .set(
          45 * Math.sin(angle) * Math.cos(elevation),
          45 * Math.sin(elevation),
          45 * Math.cos(angle) * Math.cos(elevation),
        )
        .add(target);
      camera.lookAt(target);
    }
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    position.copy(bedroom).project(camera);
    pumpAnchor.copy(model.pump.position);
    pumpAnchor.y = 1.2;
    pumpAnchor.project(camera);
    return [position, pumpAnchor];
  }
  return draw;
}
