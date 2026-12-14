// Measure a shared inspection crop against every selected vertex of both shipped LODs.
import { NodeIO } from '../../_work/env/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '../../_work/env/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '../../_work/env/node_modules/meshoptimizer/meshopt_decoder.mjs';
import { readFile,writeFile } from 'node:fs/promises';
const load=async path=>JSON.parse(await readFile(path,'utf8'));
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const meta=await load('dist/assets/models/unit.json');
const cameras={};
const run=[];
for (const lod of [0,1]){
  const doc=await io.read('assets/models/unit-lod'+lod+'.glb');
  const chunks=await load('assets/models/pieces-'+lod+'.json');
  run.push([doc.getRoot().listNodes(),chunks]);
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
for (const part of meta.parts){
  const k=part.id;
  const pose=meta.poses.find(p=>p.id===part.shot);
  const yaw=({left:-62,feed:144,inlet:138,return:133,supply:216,pump:25,evapSensor:135,
    reverse:17,pressureLow:141,pressureHigh:42,serviceLow:-28,waterPressure:45,switchHigh:-38,flow:133})[k]??pose.yaw;
  const pitch=({lid:30,grille:8,return:16,supply:16,hose:15})[k]??pose.pitch;
  const a=yaw*Math.PI/180,b=pitch*Math.PI/180;
  const basis=[
    [Math.cos(a),Math.sin(a),0],
    [-Math.sin(a)*Math.sin(b),Math.cos(a)*Math.sin(b),Math.cos(b)],
    [Math.sin(a)*Math.cos(b),-Math.cos(a)*Math.cos(b),Math.sin(b)]
  ];
  const lo=basis.map(()=>Infinity),hi=lo.map(()=>-Infinity);
  for(const [nodes,chunks] of run) {
    let count=0;
    for (const n of nodes){
      if(!n.getMesh())continue;
      const name=n.getName()==='fanRotor'?'fan':n.getName();
      if(!(k==='pack'?meta.groups.pump.includes(name):name===part.group))continue;
      const m=n.getWorldMatrix();
      for(const [i,p] of n.getMesh().listPrimitives().entries()){
        const pos=p.getAttribute('POSITION'),idx=p.getIndices().getArray();
        const bins=(k==='pack'?null:chunks[name]?.[i]?.[k])??[0,idx.length];
        const v=[];
        for(let l=0;l<bins.length;l+=2)for(let j=bins[l];j<bins[l+1];j++) {
          const [x,y,z]=pos.getElement(idx[j],v);
          const world=i=>1000*(x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]);
          const p=[world(0),-world(2),world(1)];
          basis.forEach((axis,index)=>{
            const q=dot(p,axis);
            lo[index]=Math.min(lo[index],q);hi[index]=Math.max(hi[index],q);
          });
          count++;
        }
      }
    }
    if(!count)throw Error('No geometry selected for '+k);
  }
  const mid=lo.map((x,i)=>(x+hi[i])/2);
  const focusMm=mid.map((v,i)=>+dot(mid,basis.map(row=>row[i])).toFixed(3));
  const span=Math.ceil(Math.max(144,hi[0]-lo[0],(hi[1]-lo[1])*1536/1080)*1.17);
  cameras[k]={yaw,pitch,span,focusMm};
}
await writeFile('heatpump/profiles/vwl75/isolation.json',JSON.stringify(cameras,null,2)+'\n');
