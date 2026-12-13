import * as T from 'three';

// Architectural study in metres. Bake the two lighting schemes into the
// vertices so the miniature and the full-size film can share one mesh.
export function houseModel() {
  const root = new T.Group();
  const light = { value: 0 };
  let seed = 814;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const srgb = (hex) => new T.Color(hex);
  const wood = [0xd4ac7d, 0x65432c],
    oak = [0xbb8960, 0x452a18],
    chalk = [0xe8dfce, 0x454239],
    metal = [0x434847, 0x172125],
    trim = [0x272d2c, 0x0d1416],
    shade = [0x6a6b60, 0x151b1b],
    glass = [0x687979, 0xc17a41],
    lamp = [0xfff3c7, 0xffe6a1],
    concrete = [0xb7ae9e, 0x343b39],
    pine = [0x697758, 0x102326];
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dusk = light;
    shader.vertexShader =
      'attribute vec3 evening; uniform float dusk;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        '#include <color_vertex>\n vColor.xyz=mix(color,evening,dusk);',
      );
  };
  const cube = new T.BoxGeometry();
  function collection(parent) {
    const points = [],
      sun = [],
      night = [];
    const transform = new T.Matrix4(),
      normal = new T.Matrix3(),
      v = new T.Vector3(),
      n = new T.Vector3();
    function add(geo, finish, x, y, z, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0, tone = 1) {
      const day = srgb(finish[0]),
        dark = srgb(finish[1]);
      transform
        .makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
        .scale(v.set(w, h, d))
        .setPosition(x, y, z);
      normal.getNormalMatrix(transform);
      const { position, normal: ns } = geo.attributes;
      for (let i = 0; i < (geo.index?.count ?? position.count); i++) {
        const k = geo.index ? geo.index.getX(i) : i;
        v.fromBufferAttribute(position, k).applyMatrix4(transform);
        n.fromBufferAttribute(ns, k).applyMatrix3(normal).normalize();
        points.push(v.x, v.y, v.z);
        const direct = Math.max(0, n.z * 0.56 + n.y * 0.75 + n.x * 0.33);
        const ao = 0.77 + 0.23 * Math.min(1, Math.max(0, v.y) / 0.85);
        const lit = finish === lamp;
        const s = lit ? 1 : (0.52 + direct * 0.65) * tone * ao;
        let t = lit ? 1.18 : (0.58 + 0.21 * n.z + 0.45 * n.y) * tone * ao;
        if (finish === wood || finish === chalk || finish === oak) {
          const band = v.y > 3.1 ? 5.85 : 2.92;
          t *= 0.28 + 0.5 * Math.min(1, Math.abs(band - v.y) * 0.65);
          if (v.z > 2.9)
            t += 0.48 * Math.exp(-((v.x - 1.42) ** 2) * 1.6) + 0.42 * Math.exp(-((v.x - 4.9) ** 2) * 1.6);
        }
        if (finish === shade) t *= 0.57;
        if (finish === pine) t *= 0.57 + v.y;
        sun.push(day.r * s, day.g * s, day.b * s);
        night.push(dark.r * t, dark.g * t, dark.b * t);
      }
    }
    function done() {
      const g = new T.BufferGeometry();
      for (const [name, array] of [
        ['position', points],
        ['color', sun],
        ['evening', night],
      ])
        g.setAttribute(name, new T.Float32BufferAttribute(array, 3));
      parent.add(new T.Mesh(g, material));
    }
    return { add, done, box: (...a) => add(cube, ...a) };
  }
  const { add, box, done } = collection(root);
  const ball = new T.IcosahedronGeometry(1, 1);

  const PI = Math.PI;
  // A dark standing-seam gable sits above two timber storeys.
  box(concrete, 0, 0.12, 0, 10.6, 0.24, 6.6);
  box(chalk, 0, 2.95, -0.55, 10.12, 5.46, 5.15);
  box(trim, 0, 3.03, 0, 10.5, 0.28, 6.55);
  box(wood, 0, 5.81, 0, 10.53, 0.2, 6.6);
  const pitch = 0.636;
  for (const side of [-1, 1]) {
    const tilt = pitch * side;
    box(metal, 0, 7.11, side * 1.86, 11.63, 0.18, 4.7, tilt);
    box(oak, 0, 7, side * 1.85, 11.5, 0.1, 4.67, tilt);
    for (let j = -12; j <= 12; j++) box(shade, j * 0.464, 7.21, side * 1.92, 0.025, 0.048, 4.68, tilt);
    box(trim, 0, 5.75, side * 3.74, 11.74, 0.22, 0.11);
    box(metal, side * 5.2, 2.92, -3.22, 0.13, 5.65, 0.14);
    for (let j = -35; j <= 35; j++) {
      const z = j * 0.09,
        height = 2.4 - Math.abs(z) * 0.74;
      box(wood, side * 5.14, 5.85 + height / 2, z, 0.135, height, 0.084, 0, 0, 0, 0.72 + 0.33 * random());
    }
  }
  box(trim, 0, 8.52, 0, 11.73, 0.11, 0.16);
  box(metal, 2.83, 8.18, -0.78, 0.5, 1.97, 0.56);
  box(trim, 2.83, 9.17, -0.78, 0.66, 0.09, 0.7);
  // Vertical battens wrap the long facade around a recessed glass corner.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 68; j++) {
      const x = -5.15 + j * 0.154;
      if (side < 0 || x > 1.3)
        box(chalk, x, 1.57, side * 3.16, 0.153, 2.69, 0.2, 0, 0, 0, 0.97 + random() * 0.05);
      if (side < 0 || (x > -1.85 && x < 2.1) || x > 4.87)
        box(wood, x, 4.45, side * 3.16, 0.14, 2.6, 0.22, 0, 0, 0, 0.72 + 0.38 * random());
    }
    for (let i = 0; i < 42; i++) {
      const z = -3.13 + i * 0.153;
      if (side > 0 || z < -0.42) box(chalk, side * 5.14, 1.59, z, 0.22, 2.69, 0.153);
      if (side > 0 || z < 0.5)
        box(oak, side * 5.14, 4.43, z, 0.24, 2.62, 0.14, 0, 0, 0, 0.73 + 0.42 * random());
    }
  }
  const glows = [];
  function facade(x, y, z, width, count, side = false) {
    const part = (finish, u, v, b, w, h, d, tone = 1) =>
      side
        ? box(finish, x - b, y + v, z + u, d, h, w, 0, 0, 0, tone)
        : box(finish, x + u, y + v, z + b, w, h, d, 0, 0, 0, tone);
    part(glass, 0, 1.29, -0.73, width, 2.61, 0.045);
    part([0x95a097, 0xffd090], 0, 2.55, -0.39, width, 0.08, 0.78);
    part([0x777566, 0xa8693b], 0, 0.04, -0.42, width, 0.07, 0.87);
    for (let i = 0; i < Math.floor(width * 11); i++) {
      const u = -width / 2 + (i + 0.5) / 11;
      const shade = 0.73 + 0.18 * Math.cos(3.2 * i) + random() * 0.13;
      part(
        [0x9c9b89, 0xff9f4d],
        u,
        1.3,
        -0.67,
        0.094,
        2.51,
        0.055,
        shade * (0.3 + 0.95 * Math.sin((i / width) * 0.77) ** 2),
      );
      if (Math.abs(u) > 0.32 * width) part([0xa3a694, 0xf3b068], u, 1.31, -0.18, 0.094, 2.55, 0.085, shade);
    }
    for (let i = 0; i <= count; i++) part(trim, width * (i / count - 0.5), 1.31, 0, 0.078, 2.67, 0.13);
    for (const v of [0.04, 2.59]) part(trim, 0, v, 0, width + 0.05, 0.09, 0.2);
    part(metal, 0, 0, 0.07, width + 0.14, 0.056, 0.24);
    for (let j = 0; j < 2; j++) {
      const u = (j - 0.5) * 0.51 * width;
      part(trim, u, 2.21, -0.35, 0.014, 0.72, 0.014);
      const pos = side ? [x + 0.35, y + 1.84, z + u] : [x + u, y + 1.84, z - 0.35];
      add(ball, lamp, ...pos, 0.134, 0.133, 0.134);
      glows.push([...pos, 1.8]);
    }
    for (let j = 0; j < 3; j++) {
      const a = width * (0.23 * j - 0.22);
      const pos = side ? [x + 0.26, y + 0.69, z + a] : [x + a, y + 0.69, z - 0.26];
      add(
        ball,
        [0xd6c6b6, j % 2 ? 0x754028 : 0xec984b],
        ...pos,
        side ? 0.16 : 0.3,
        0.242,
        side ? 0.3 : 0.16,
        0,
        0,
        0.24,
      );
    }
    if (width > 2.8) {
      const u = width * 0.32;
      part(trim, u, 0.3, -0.17, 0.23, 0.47, 0.23);
      for (let j = 0; j < 15; j++) {
        const a = j * 2.4;
        const offset = 0.151 * Math.cos(a);
        const pos = side
          ? [x + 0.18, y + 0.56 + j * 0.042, z + u + offset]
          : [x + u + offset, y + 0.56 + j * 0.042, z - 0.18];
        add(
          ball,
          [0x333829, 0x45381c],
          ...pos,
          side ? 0.08 : 0.18,
          0.053,
          side ? 0.18 : 0.08,
          0,
          0,
          0.62 * Math.cos(a),
        );
      }
      part(trim, u, 0.81, -0.19, 0.03, 0.87, 0.03);
    }
    // Dark silhouettes of furniture behind the glazing.
    part([0x686258, 0x44291d], 0, 0.36, -0.31, width * 0.66, 0.32, 0.5);
    part([0xb4a897, 0xa35622], 0, 0.66, -0.51, width * 0.64, 0.38, 0.15);
    for (const u of [-0.26, 0.26]) part(trim, u * width, 0.12, -0.17, 0.06, 0.22, 0.06);
  }
  facade(-2, 0.245, 3.18, 6.58, 5);
  facade(-3.59, 3.15, 3.18, 3.33, 3);
  facade(3.43, 3.15, 3.18, 2.9, 2);
  facade(-5.2, 0.245, 1.35, 3.64, 3, true);
  facade(-5.2, 3.15, 1.78, 2.7, 2, true);
  box(trim, 1.36, 1.53, 3.31, 0.1, 2.85, 0.1);
  for (let i = 0; i < 16; i++)
    box(oak, 1.56 + i * 0.095, 1.55, 3.3, 0.085, 2.61, 0.12, 0, 0, 0, 0.81 + 0.32 * random());
  // Terrace, entrance, path and recessed strips.
  box(shade, -2, 0.105, 4.23, 7.32, 0.19, 2.08);
  for (let j = 0; j < 15; j++)
    box(oak, -2, 0.22, 3.27 + j * 0.139, 7.35, 0.045, 0.133, 0, 0, 0, 0.93 + random() * 0.1);
  for (let j = 0; j < 3; j++) {
    box(concrete, -1, 0.16 - 0.06 * j, 5.46 + j * 0.33, 3.24, 0.106, 0.38);
    box(lamp, -1, 0.113 - 0.06 * j, 5.666 + j * 0.33, 3.08, 0.018, 0.02);
  }
  for (let j = 0; j < 5; j++) box(concrete, -1, 0.024, 6.75 + j * 0.88, 2.5, 0.06, 0.72);
  for (const x of [-4.93, 1.48, 4.91]) {
    box(trim, x, 2.16, 3.41, 0.14, 0.38, 0.16);
    box(lamp, x, 2.01, 3.42, 0.09, 0.08, 0.19);
    glows.push([x, 2.01, 3.58, 1.2]);
  }
  for (const i of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const x = -1 + i * 1.7,
        z = 6 + j * 1.72;
      box(trim, x, 0.26, z, 0.11, 0.52, 0.11);
      box(lamp, x, 0.47, z, 0.12, 0.08, 0.12);
      glows.push([x, 0.46, z, 0.95]);
    }
  // Low planting and fine tufts along the foundation.
  for (let i = 0; i < 100; i++) {
    const x = -5.8 + random() * 11.6,
      z = 5.8 + random() * 1.04;
    if ((x > -3 && x < 1.1) || x > 2.3) continue;
    const h = 0.14 + random() * 0.31;
    add(ball, pine, x, 0.09, z, 0.35, h, 0.32, 0, 0, 0, 0.5 + random());
  }
  done();
  const pump = new T.Group();
  const unit = collection(pump);
  const cabinet = [0x3e4c4a, 0x293535];
  unit.box(concrete, 0, 0.078, 0, 1.53, 0.16, 0.78);
  unit.box(cabinet, 0, 0.946, 0, 1.2, 1.52, 0.43);
  unit.box(metal, 0, 1.7, 0, 1.24, 0.04, 0.45);
  for (const y of [0.57, 1.29]) {
    unit.add(new T.CylinderGeometry(1, 1, 1, 40), trim, -0.258, y, 0.222, 0.319, 0.035, 0.319, PI / 2);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      unit.add(
        ball,
        concrete,
        -0.258 + 0.151 * Math.cos(a),
        y + 0.151 * Math.sin(a),
        0.248,
        0.124,
        0.05,
        0.024,
        0,
        0,
        a + 0.35,
      );
    }
  }
  for (let j = 0; j < 36; j++) unit.box(cabinet, -0.258, 0.274 + j * 0.037, 0.273, 0.661, 0.013, 0.025);
  unit.box([0xdafb8a, 0xdafb8a], 0.44, 1, 0.226, 0.173, 0.035, 0.02);
  unit.done();
  root.add(pump);
  // Small additive highlights are only visible during blue hour.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [at, alpha] of [
    [0, 1],
    [0.12, 0.42],
    [0.37, 0.11],
    [1, 0],
  ])
    grad.addColorStop(at, 'rgba(255,255,255,' + alpha + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  const halo = new T.SpriteMaterial({
    map: new T.CanvasTexture(canvas),
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    color: 0xff9a41,
  });
  for (const [x, y, z, s] of glows) {
    const dot = new T.Sprite(halo);
    dot.position.set(x, y, z);
    dot.scale.setScalar(s);
    root.add(dot);
  }
  return { root, pump, light, halo, material, collection, random };
}
