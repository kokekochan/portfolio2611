// Read the actual optimized triangle stream, including normalized positions, for picking.
import { NodeIO } from '../../_work/env/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '../../_work/env/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '../../_work/env/node_modules/meshoptimizer/meshopt_decoder.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
for (const [lod,level] of ['desktop','mobile'].entries()) {
  const doc = await io.read('assets/models/unit-lod'+lod+'.glb');
  const folder='_work/v4/pieces/'+level+'/';
  await mkdir(folder,{recursive:true});
  for (const n of doc.getRoot().listNodes()) {
    const name=n.getName();
    if(!['frame','sensors','evap','pipes','water'].includes(name))continue;
    const m=n.getWorldMatrix();
    for(const [i,p] of n.getMesh().listPrimitives().entries()) {
      const pos=p.getAttribute('POSITION');
      const idx=p.getIndices().getArray();
      const centers=new Float32Array(idx.length);
      const v=[];
      for(let j=0;j<idx.length;j++) {
        const [x,y,z]=pos.getElement(idx[j],v);
        for(let k=0;k<3;k++)centers[j-j%3+k]+=(x*m[k]+y*m[4+k]+z*m[8+k]+m[12+k])/3;
      }
      await writeFile(folder+name+'-'+i+'.bin',centers);
    }
  }
}
