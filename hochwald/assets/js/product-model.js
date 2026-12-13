import * as THREE from 'three';
import { drawHochwaldMark } from './emblem.js';

function roundedBox(width, height, depth, radius = .06) {
  const x = -width / 2;
  const y = -height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(.01, depth - radius * 2),
    steps: 1,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: radius,
    bevelThickness: radius,
    curveSegments: 5,
  });
  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

function addMesh(parent, geometry, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function brushedTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#808080';
  context.fillRect(0, 0, 256, 256);
  let seed = 17;
  const random = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 1700; i++) {
    const shade = Math.floor(85 + random() * 100);
    context.strokeStyle = `rgba(${shade},${shade},${shade},${.12 + random() * .24})`;
    context.lineWidth = .35 + random();
    const y = random() * 256;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(256, y + (random() - .5) * 2);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 1);
  return texture;
}

function nameplateTexture(model) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 512, 256);
  gradient.addColorStop(0, '#333c37');
  gradient.addColorStop(.45, '#111915');
  gradient.addColorStop(1, '#28322d');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 256);
  context.strokeStyle = 'rgba(244,245,242,.34)';
  context.lineWidth = 3;
  context.strokeRect(7, 7, 498, 242);
  drawHochwaldMark(context, 25, 38, 104, '#f4f5f2');
  context.fillStyle = '#f4f5f2';
  context.font = '400 31px "JetBrains Mono", monospace';
  context.fillText('HOCHWALD', 154, 86);
  context.fillStyle = 'rgba(244,245,242,.66)';
  context.font = '300 22px "JetBrains Mono", monospace';
  context.fillText('WÄRMETECHNIK', 154, 124);
  context.fillStyle = '#dfff4f';
  context.fillRect(154, 150, 42, 2);
  context.fillStyle = '#f4f5f2';
  context.font = '400 38px "JetBrains Mono", monospace';
  context.fillText(model, 154, 204);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createProductModel(model = 'HW-09', { internals = false } = {}) {
  const product = new THREE.Group();
  product.name = `Hochwald ${model}`;
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0x17241f,
    metalness: .48,
    roughness: .3,
    clearcoat: .28,
    clearcoatRoughness: .26,
  });
  const paintDark = new THREE.MeshStandardMaterial({ color: 0x0c1411, metalness: .38, roughness: .42 });
  const steel = new THREE.MeshPhysicalMaterial({
    color: 0xaeb8b2,
    metalness: .94,
    roughness: .25,
    bumpMap: brushedTexture(),
    bumpScale: .012,
  });
  const machined = new THREE.MeshStandardMaterial({ color: 0x737e78, metalness: .9, roughness: .28 });
  const black = new THREE.MeshStandardMaterial({ color: 0x050907, metalness: .16, roughness: .62 });

  addMesh(product, roundedBox(2, 2.42, 1.08, .12), paint, [0, 1.43, 0]);
  addMesh(product, roundedBox(1.88, 2.28, .05, .07), paintDark, [0, 1.43, .555]);

  // Brushed stainless perimeter and service-frame details.
  addMesh(product, roundedBox(2.04, .07, 1.12, .025), steel, [0, 2.62, 0]);
  addMesh(product, roundedBox(2.04, .08, 1.12, .025), steel, [0, .24, 0]);
  addMesh(product, roundedBox(.07, 2.4, .08, .02), steel, [-1, 1.43, .56]);
  addMesh(product, roundedBox(.07, 2.4, .08, .02), steel, [1, 1.43, .56]);
  addMesh(product, roundedBox(.04, 2.2, .06, .012), machined, [.28, 1.43, .61]);

  // Fan assembly.
  addMesh(product, new THREE.CircleGeometry(.63, 80), black, [-.4, 1.67, .59]);
  addMesh(product, new THREE.TorusGeometry(.62, .035, 12, 96), steel, [-.4, 1.67, .63]);
  addMesh(product, new THREE.TorusGeometry(.54, .012, 8, 80), machined, [-.4, 1.67, .64]);
  const rotor = new THREE.Group();
  rotor.name = 'productFanRotor';
  rotor.position.set(-.4, 1.67, .66);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.bezierCurveTo(.16, .02, .31, .18, .24, .35);
  bladeShape.bezierCurveTo(.18, .45, .05, .31, 0, 0);
  const bladeGeometry = new THREE.ExtrudeGeometry(bladeShape, {
    depth: .018,
    steps: 1,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: .008,
    bevelThickness: .006,
    curveSegments: 8,
  });
  for (let i = 0; i < 7; i++) {
    const blade = addMesh(rotor, bladeGeometry, machined);
    blade.scale.set(1.32, 1.32, 1);
    blade.rotation.z = i * Math.PI * 2 / 7;
  }
  addMesh(rotor, new THREE.CylinderGeometry(.115, .115, .09, 40), steel, [0, 0, .035], [Math.PI / 2, 0, 0]);
  product.add(rotor);

  // Fine ventilation louvers and recessed shadow gaps.
  addMesh(product, roundedBox(.76, 1.55, .035, .025), black, [.67, 1.53, .6]);
  for (let i = 0; i < 13; i++) {
    const y = .84 + i * .112;
    const slat = addMesh(product, roundedBox(.7, .035, .055, .012), i % 2 ? machined : steel, [.67, y, .64]);
    slat.rotation.x = -.16;
  }

  // Service plate, fasteners, feet and a restrained status point.
  addMesh(product, roundedBox(.5, .28, .025, .018), steel, [.53, .54, .62]);
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(.46, .23),
    new THREE.MeshBasicMaterial({ map: nameplateTexture(model), toneMapped: false }),
  );
  plate.position.set(.53, .54, .64);
  product.add(plate);

  for (const [x, y] of [[-.91, 2.5], [.91, 2.5], [-.91, .36], [.91, .36]]) {
    addMesh(product, new THREE.CylinderGeometry(.022, .022, .014, 16), machined, [x, y, .63], [Math.PI / 2, 0, 0]);
  }
  addMesh(product, roundedBox(.42, .18, .72, .04), paintDark, [-.62, .1, 0]);
  addMesh(product, roundedBox(.42, .18, .72, .04), paintDark, [.62, .1, 0]);
  addMesh(product, new THREE.CircleGeometry(.018, 20), new THREE.MeshBasicMaterial({ color: 0xdfff4f }), [.84, .54, .645]);

  const directChildren = [...product.children];
  const parts = {
    casing: new THREE.Group(),
    frame: new THREE.Group(),
    fan: new THREE.Group(),
    louvers: new THREE.Group(),
    service: new THREE.Group(),
    mounting: new THREE.Group(),
    sensor: new THREE.Group(),
  };
  for (const [name, group] of Object.entries(parts)) {
    group.name = name;
    product.add(group);
  }
  const partForIndex = (index) => {
    if (index <= 1) return 'casing';
    if (index <= 6) return 'frame';
    if (index <= 10) return 'fan';
    if (index <= 24) return 'louvers';
    if (index <= 26) return 'service';
    if (index <= 32) return 'mounting';
    return 'sensor';
  };
  directChildren.forEach((child, index) => parts[partForIndex(index)].attach(child));
  // Guard stays fixed while the rotor spins. Keep each subassembly with its exploded part.
  const guard = new THREE.Group();
  guard.position.set(-.4, 1.67, .78);
  parts.fan.add(guard);
  const graphite = new THREE.MeshStandardMaterial({ color: 0x45534e, roughness: .42, metalness: .65 });
  for (let i = 0; i < 10; i++) {
    addMesh(guard, new THREE.TorusGeometry(.165 + .051*i, .006, 5, 64), graphite);
  }
  for (let i = 0; i < 6; i++) {
    const spoke = addMesh(guard, new THREE.BoxGeometry(1.24, .012, .012), graphite, [0,0,-.013]);
    spoke.rotation.z = Math.PI*i/6;
  }
  addMesh(guard, new THREE.CylinderGeometry(.13,.14,.045,48), paintDark, [0,0,.012], [Math.PI/2,0,0]);
  addMesh(guard, new THREE.TorusGeometry(.115,.004,6,48), steel, [0,0,.036]);
  const signal = new THREE.MeshBasicMaterial({color:0xdfff4f});
  addMesh(guard, new THREE.BoxGeometry(.091,.012,.01), signal, [0,0,.037]);
  addMesh(parts.fan, new THREE.CylinderGeometry(.63,.63,.13,64,1,true), graphite,
    [-.4,1.67,.702], [Math.PI/2,0,0]);

  // Recessed fin banks on both sides, with bracing and a rear service manifold.
  for (const side of [-1,1]) {
    addMesh(parts.casing, roundedBox(.03,1.94,.83,.01), black, [side*1.12,1.47,0]);
    for (let i=0; i<21; i++) {
      addMesh(parts.casing, new THREE.BoxGeometry(.05,1.87,.014), machined,
        [side*1.14,1.47,(i-10)*.038], [0,.38,0]);
    }
    for (const y of [.51,1.47,2.43]) {
      addMesh(parts.casing, new THREE.BoxGeometry(.046,.032,.88), machined, [side*1.15,y,0]);
    }
  }
  const copper = new THREE.MeshStandardMaterial({color:0xcf8351,metalness:.78,roughness:.32});
  for (const x of [-.67,-.32]) {
    const pipe = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x,1.97,-.51), new THREE.Vector3(x,1.91,-.64),
      new THREE.Vector3(x,.79,-.64), new THREE.Vector3(x,.73,-.84)
    ]);
    addMesh(parts.casing, new THREE.TubeGeometry(pipe,32,.039,12), copper);
    addMesh(parts.casing, new THREE.CylinderGeometry(.08,.08,.105,6), steel,[x,.73,-.83],[Math.PI/2,0,0]);
    addMesh(parts.casing, new THREE.CircleGeometry(.046,24), black,[x,.73,-.884],[0,Math.PI,0]);
  }
  addMesh(parts.service, roundedBox(1.05,.48,.04,.025), paint, [-.39,.67,.67]);
  for (let i=0; i<5; i++) {
    addMesh(parts.service, new THREE.BoxGeometry(.76,.022,.018), black, [-.39,.55+i*.06,.71]);
  }
  for (const x of [-.62,.62]) {
    addMesh(parts.mounting, roundedBox(.56,.042,.98,.014), graphite,[x,.023,0]);
  }
  // Only inspection views need hidden geometry. The casing moves back to expose it.
  if (internals) {
    const core = new THREE.Group();
    parts.core = core;
    product.add(core);
    addMesh(core, new THREE.CylinderGeometry(.235,.235,.89,32), graphite, [-.42,.97,.26]);
    addMesh(core, new THREE.SphereGeometry(.235,32,12,0,Math.PI*2,0,Math.PI/2), graphite, [-.42,1.415,.26]);
    for (const y of [.53,.65,1.4]) {
      addMesh(core, new THREE.CylinderGeometry(.248,.248,.041,32), steel, [-.42,y,.26]);
    }
    for (let i=0; i<12; i++) {
      addMesh(core, new THREE.BoxGeometry(.49,.044,.32), machined, [.5,.63+i*.075,.25]);
    }
    for (const [x,y] of [[-.42,2.14],[-.17,1.9]]) {
      const end = x + .8;
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.42,1.28,.26), new THREE.Vector3(x,1.62,.26),
        new THREE.Vector3(x,y-.13,.26), new THREE.Vector3(x+.13,y,.26),
        new THREE.Vector3(end-.13,y,.26), new THREE.Vector3(end,y-.13,.26),
        new THREE.Vector3(end,1.44,.26)
      ]);
      addMesh(core, new THREE.TubeGeometry(path,40,.036,10), copper);
    }
  }
  product.userData.parts = parts;
  product.userData.fanRotor = rotor;
  return product;
}

export function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x111713);
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(12, 8, 12),
    new THREE.MeshBasicMaterial({ color: 0x28332c, side: THREE.BackSide }),
  );
  room.add(shell);
  for (const [position, scale, color] of [
    [[-3, 5, 2], [4, 2, 1], 0xffffff],
    [[4, 3, 3], [2, 3, 1], 0xdce8df],
    [[0, 4, -4], [4, 1, 1], 0xbfd3c4],
  ]) {
    const lightCard = new THREE.Mesh(new THREE.PlaneGeometry(scale[0], scale[1]), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    lightCard.position.set(...position);
    lightCard.lookAt(0, 1, 0);
    room.add(lightCard);
  }
  const target = pmrem.fromScene(room, .04);
  room.traverse((object) => {
    if (object.geometry) object.geometry.dispose();
    if (object.material) object.material.dispose();
  });
  pmrem.dispose();
  return target.texture;
}
