// Project both decoded LODs through the entire native scroll, including the in-between angles.
import { NodeIO } from '../../_work/env/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '../../_work/env/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '../../_work/env/node_modules/meshoptimizer/meshopt_decoder.mjs';
import { readFile,writeFile } from 'node:fs/promises';
import { atStep } from '../../assets/js/mechanics.js';
import { config } from '../../assets/js/config.js';
import assert from 'node:assert/strict';
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const meta=JSON.parse(await readFile('dist/assets/models/unit.json','utf8'));
const W=1536,H=1080;
function positions(node){
  const m=node.getWorldMatrix(),array=[],v=[];
  for(const p of node.getMesh().listPrimitives()){
    const points=p.getAttribute('POSITION');
    for(let i=0;i<points.getCount();i++){
      const [x,y,z]=points.getElement(i,v);
      const world=k=>1000*(x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12]);
      array.push(world(0),-world(2),world(1));
    }
  }
  return new Float32Array(array);
}
const results=[];
for(const lod of [0,1]){
  const doc=await io.read('assets/models/unit-lod'+lod+'.glb');
  const nodes=doc.getRoot().listNodes(),fan=nodes.find(x=>x.getName()==='fan').getWorldMatrix();
  const pivot=[1000*fan[12],1000*fan[13]];
  const geometry=nodes.filter(n=>n.getMesh()&&n.getName()).map(n=>
    [n.getName()==='fanRotor'?'fan':n.getName(),positions(n)]);
  const minimum=Array.from({length:9},()=>({clearancePx:Infinity}));
  const seen=new Set();
  for(let i=0;i<=900;i++){
    const step=i/100,f=atStep(meta,step);
    const j=Math.min(8,Math.floor(step)),{camera:c}=f;
    const a=c.yaw*Math.PI/180,b=c.pitch*Math.PI/180;
    const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    const co=Math.cos(f.fan),si=Math.sin(f.fan),s=W/c.span;
    const [fx,fy,fz]=c.focusMm;
    let bound=Infinity,name;
    function test(key,x,y,z,mm=0){
      const u=(x-fx)*ca+(y-fy)*sa;
      const v=((y-fy)*ca-(x-fx)*sa)*sb+(z-fz)*cb;
      const margin=Math.min(W*.5-s*(Math.abs(u)+mm),H*.5-s*(Math.abs(v)+mm));
      if(margin<bound){bound=margin;name=key}
    }
    for(const [key,xyz] of geometry){
      if(f.opacity[key]<=.002)continue;
      const shift=meta.exploded[key]?.map(v=>v*f.amounts[key])||[0,0,0];
      const rotate=key==='fan'&&f.fan;
      const [dx,dy,dz]=shift;
      for(let n=0;n<xyz.length;n+=3){
        let x=xyz[n],z=xyz[n+2];
        if(rotate){
          const rx=x-pivot[0],rz=z-pivot[1];
          x=pivot[0]+co*rx-si*rz;
          z=pivot[1]+si*rx+co*rz;
        }
        test(key,x+dx,xyz[n+1]+dy,z+dz);
      }
    }
    for(const [id,bolt] of Object.entries(meta.fasteners)){
      const owner=bolt.belongs;
      if(f.amounts[owner]>0)assert.equal(f.screws[id],1);
      if(f.screws[id]>0&&bolt.stage){
        for(const [other,group] of Object.entries(meta.fasteners))
          if(group.belongs===owner&&group.stage<bolt.stage)assert.equal(f.screws[other],1);
      }
      if(f.opacity[owner]<=.25)continue;
      seen.add(id);
      const dir=bolt.axis;
      const pt=bolt.origin.map((o,k)=>o+meta.exploded[owner][k]*f.amounts[owner]+
         (dir.at(-1)==='xyz'[k]?config.motion.extractionMm*f.screws[id]*(dir.startsWith('-')?-1:1):0));
      test(id,...pt,16);
    }
    if(bound<minimum[j].clearancePx)minimum[j]={clearancePx:+bound.toFixed(2),step,part:name};
  }
  assert.equal(seen.size,16);
  results.push({lod,positions:901,fasteners:seen.size,minimum});
  console.log(lod,minimum);
}
assert.ok(results.every(x=>x.minimum.every(v=>v.clearancePx>=4)),'A moving part is too near the frame boundary.');
await writeFile('docs/qa/trajectory.json',JSON.stringify({view:[W,H],unit:'px',screwBoundsMm:16,results},null,2)+'\n');
