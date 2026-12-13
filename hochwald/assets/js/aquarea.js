import * as T from 'three';

// Panasonic WH-WXG09ME8, installation manual IT, pp. 8, 11, 17.
// Coordinates in mm from base centre, +Z toward the viewer. Only the envelope,
// foot spacing and connector elevations are dimensioned here. Interior geometry
// follows the component diagram, not a dimensioned pipe or fabrication schedule.
export const scale = 1 / 560;
export const travel = {
  casing: [0,0,0], grille: [-1000,0,680], panel: [1250,0,280],
  lid: [0,470,0], terminal: [580,370,530], fan: [-240,0,310], water: [255,0,15]
};

export function createReference() {
  const root = new T.Group();
  const parts = root.userData.parts = {};
  for (const key of Object.keys(travel)) {
    const group = parts[key] = new T.Group();
    group.name = key;
    group.scale.setScalar(scale);
    root.add(group);
  }
  const { casing, grille, panel, lid, terminal, fan, water } = parts;
  const metal = (color, metalness=.55, roughness=.35) =>
    new T.MeshStandardMaterial({color, metalness, roughness});
  const shell = metal(0x46514f), edge = metal(0x929e9d), dark = metal(0x151d20);
  const blade = metal(0x667574), brass = metal(0xc89155), pipe = metal(0xd0d8d1);
  const ice = metal(0xc5d0cf,.18), black = metal(0x080f12,.16);
  function mesh(parent, geometry, material, x,y,z) {
    const obj = new T.Mesh(geometry,material);
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  const box = (g,m,x,y,z,w,h,d) => mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
  function cylinder(g,m,x,y,z,r,h,front=false) {
    const obj = mesh(g,new T.CylinderGeometry(r,r,h,32),m,x,y,z);
    if (front) obj.rotation.x = Math.PI/2;
    return obj;
  }
  function tube(g,m,r,points) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    mesh(g,new T.TubeGeometry(path,points.length*6,r,10),m,0,0,0);
  }
  // Base, folded rear frame, divider and three pressed channels on the lid.
  for (const x of [-414.5,414.5]) box(casing,dark,x,10,0,80,20,430);
  box(casing,shell,0,34,0,1200,28,430);
  box(casing,dark,0,760,-206,1200,1450,18);
  for (const x of [-590,58]) box(casing,shell,x,770,-6,16,1440,396);
  box(lid,shell,0,1500,0,1200,32,430);
  for (const z of [-131,0,131]) box(lid,edge,0,1518,z,1100,4,70);
  for (const x of [-250,0,250]) cylinder(lid,dark,x,1518,-130,20,4);
  // Two rear connectors, elevations from the rear view (p. 8).
  for (const y of [159,451]) cylinder(casing,brass,430,y,-243.5,24,57,true);

  // The left grille is in two sections. The two fan apertures are cut through
  // a single sheet, so the rotors stay visible from either side.
  const sheet = new T.Shape();
  sheet.moveTo(-584,50);
  sheet.lineTo(50,50); sheet.lineTo(50,1480); sheet.lineTo(-584,1480);
  sheet.closePath();
  const wing = new T.Shape();
  wing.moveTo(0,0);
  wing.bezierCurveTo(-40,125,-6,241,65,267);
  wing.bezierCurveTo(158,236,202,166,208,109);
  wing.bezierCurveTo(124,125,87,20,0,0);
  const wingGeo = new T.ExtrudeGeometry(wing,{depth:6,bevelEnabled:false});
  for (const y of [380,1050]) {
    const hole = new T.Path();
    hole.absarc(-267,y,298,0,2*Math.PI,true);
    sheet.holes.push(hole);
    mesh(fan,new T.TorusGeometry(298,8,8,64),edge,-267,y,166);
    box(casing,black,-267,y,-145,615,660,30);
    box(fan,edge,-267,y,2,47,621,35);
    for (let i=0;i<4;i++) {
      const vane = mesh(fan,wingGeo,blade,-267,y,95);
      vane.rotation.order='ZXY';
      vane.rotation.z=i*Math.PI/2+.24;
      vane.rotation.x=.18;
    }
    cylinder(fan,dark,-267,y,96,72,125,true);
    cylinder(fan,edge,-267,y,164,50,12,true);
    cylinder(fan,black,-267,y,174,17,9,true);
  }
  mesh(fan,new T.ExtrudeGeometry(sheet,{depth:8,curveSegments:32,bevelEnabled:false}),shell,0,0,154);
  for (const y of [400,1120]) {
    for (const x of [-583,49]) box(grille,dark,x,y,198,16,714,34);
    for (const dy of [-350,350]) box(grille,shell,-267,y+dy,198,623,14,34);
    for (let j=-16;j<=16;j++) box(grille,dark,-267,y+j*21,207,620,7,13).rotation.x=.32;
    for (let j=-4;j<=4;j++) box(grille,dark,-267+j*68,y,194,5,690,8);
    for (const x of [-583,49]) for (const dy of [-335,335])
      cylinder(grille,edge,x,y+dy,213,6,4,true);
  }
  // Front plate 1 wraps the right side. Terminal cover 3 sits behind it.
  box(panel,shell,327,762,200,546,1436,26);
  box(panel,shell,591,762,-6,18,1436,402);
  for (const x of [133,340]) box(panel,dark,x,506,214,11,804,2);
  for (const y of [104,908]) box(panel,dark,236,y,214,211,8,2);
  box(panel,dark,504,606,214,98,42,2);
  box(panel,edge,504,614,215,82,6,1);
  for (const x of [82,563]) for (const y of [70,1450,760])
    cylinder(panel,edge,x,y,214,6,2,true);
  box(casing,edge,323,1290,-42,479,310,244);
  box(casing,dark,336,1260,89,372,162,20);
  for (let i=0;i<8;i++) {
    box(casing,ice,193+i*40,1260,125,36,95,52);
    box(casing,dark,193+i*40,1270,155,24,23,9);
  }
  box(terminal,shell,330,1260,178,399,192,12);
  for (const x of [148,512]) for (const y of [1180,1340])
    cylinder(terminal,edge,x,y,188,7,8,true);

  // Component groups 7–12. Short tube runs are illustrative, not a circuit.
  cylinder(casing,dark,220,313,10,113,517);
  for (const y of [83,550]) cylinder(casing,edge,220,y,10,114,15);
  box(casing,shell,220,345,133,142,151,62);
  cylinder(water,edge,510,896,-87,53,332);
  box(water,edge,425,665,-69,123,523,158);
  for (let i=0;i<15;i++) box(water,dark,425,456+i*30,14,120,7,8);
  cylinder(water,dark,464,232,61,83,147,true);
  cylinder(water,edge,464,232,143,67,17,true);
  cylinder(water,black,464,232,155,33,12,true);
  cylinder(water,brass,491,118,0,32,87);
  tube(water,pipe,20,[[465,288,64],[460,349,64],[546,392,44],[548,555,16],[451,613,21],[452,810,81],[391,868,98]]);
  for (const y of [350,545,808]) cylinder(water,brass,y===545?548:458,y,y===545?17:68,29,39);
  for (const x of [127,188,260]) {
    tube(casing,brass,12,[[x,1128,20],[x,980,53],[x+36,917,71],[x+36,713,71],[x,656,40],[x,565,14]]);
    cylinder(casing,pipe,x+36,775,71,20,46);
  }
  return root;
}
