import * as THREE from 'three';

export const CAD_COLORS = {
  void: 0x0b1111,
  ink: 0xf4f5f2,
  neon: 0xdfff4f,
};

export function createCadLineMaterial(opacity = 0.36, color = CAD_COLORS.ink) {
  return new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false,
  });
}

export function makeCadMesh(geometry, {
  opacity = 0.36,
  color = CAD_COLORS.ink,
  occlusion = 0.8,
  threshold = 15,
} = {}) {
  const group = new THREE.Group();
  const occlusionMaterial = new THREE.MeshBasicMaterial({
    color: CAD_COLORS.void,
    transparent: true,
    opacity: occlusion,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const solid = new THREE.Mesh(geometry, occlusionMaterial);
  solid.renderOrder = 0;

  const line = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, threshold),
    createCadLineMaterial(opacity, color),
  );
  line.renderOrder = 1;
  line.userData.cadLine = true;
  line.userData.baseOpacity = opacity;

  group.add(solid, line);
  group.userData.cad = true;
  group.userData.occlusionMaterial = occlusionMaterial;
  return group;
}

export function makeCadLine(points, {
  closed = false,
  opacity = 0.36,
  color = CAD_COLORS.ink,
} = {}) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = createCadLineMaterial(opacity, color);
  const line = closed ? new THREE.LineLoop(geometry, material) : new THREE.Line(geometry, material);
  line.userData.cadLine = true;
  line.userData.baseOpacity = opacity;
  return line;
}

export function makeCadCircle(radius, options = {}) {
  const points = [];
  const segments = options.segments ?? 64;
  for (let i = 0; i < segments; i++) {
    const angle = i / segments * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
  }
  return makeCadLine(points, { ...options, closed: true });
}

export function tagCadTree(root, component, level = 'hardware') {
  if (!root) return;
  root.traverse((object) => {
    if (!object.userData.cadLine || !object.material) return;
    object.material.userData.component = component;
    object.material.userData.level = level;
    if (object.material.userData.baseOpacity === undefined) {
      object.material.userData.baseOpacity = object.material.opacity;
    }
  });
}
