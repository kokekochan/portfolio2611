import * as THREE from 'three';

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
    const lightCard = new THREE.Mesh(
      new THREE.PlaneGeometry(scale[0], scale[1]),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
    );
    lightCard.position.set(...position);
    lightCard.lookAt(0, 1, 0);
    room.add(lightCard);
  }
  const target = pmrem.fromScene(room, 0.04);
  room.traverse((object) => {
    if (object.geometry) object.geometry.dispose();
    if (object.material) object.material.dispose();
  });
  pmrem.dispose();
  return target.texture;
}
