// The only module that talks to WebGPURenderer. All coordinates arrive in millimetres.
import * as T from '../vendor/three.js';
import { config } from './config.js';
import { url, read } from './shared.js';
const vector=([x,y,z])=>new T.Vector3(x,z,-y).multiplyScalar(.001);
const defaultColors={A:0xff6927,B:0xbe3214,C:0x864022};

// Collapse the two stencil passes to one draw each. This also handles the
// instanced fasteners, disconnected components and nested hollow parts.
function makeSection(scene,objects,edition) {
  const cutting=new T.ClippingGroup();
  const plane=new T.Plane(new T.Vector3(0,0,-1),0);
  cutting.clippingPlanes=[plane];
  const geom=new T.BufferGeometry();
  const transform=new T.Matrix4(),point=new T.Vector3();
  const back=new T.Group();
  scene.add(cutting,back);
  cutting.renderOrder=-2;
  for(const [side,op] of [[T.BackSide,T.IncrementWrapStencilOp],[T.FrontSide,T.DecrementWrapStencilOp]]) {
    const m=new T.MeshBasicMaterial({side,depthWrite:false,depthTest:false,colorWrite:false,stencilWrite:true,
      stencilFunc:T.AlwaysStencilFunc,stencilFail:op,stencilZFail:op,stencilZPass:op});
    const mesh=new T.Mesh(geom,m);
    mesh.frustumCulled=false;
    mesh.renderOrder=-2;
    cutting.add(mesh);
  }
  const bytes=new Uint8Array(64*64*4);
  const dark=new T.Color(edition==='A'?0x381708:0xf4f3ed).convertLinearToSRGB();
  const bright=new T.Color(defaultColors[edition]).convertLinearToSRGB();
  for(let i=0;i<4096;i++){
    const c=(i%64+(i>>6))%32<7?dark:bright;
    bytes.set([Math.round(c.r*255),Math.round(c.g*255),Math.round(c.b*255),255],4*i);
  }
  const map=new T.DataTexture(bytes,64,64);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(78,48);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  const cap=new T.Mesh(new T.PlaneGeometry(5.2,3.2),
    new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false,stencilWrite:true,
      stencilRef:0,stencilFunc:T.NotEqualStencilFunc,stencilFail:T.ZeroStencilOp,stencilZFail:T.ZeroStencilOp,stencilZPass:T.ZeroStencilOp}));
  cap.renderOrder=-1;
  cap.position.y=.6;
  back.renderOrder=-1;
  back.add(cap);
  let last,field;
  return (visible,slice,key)=>{
    back.visible=cutting.visible=visible;
    if(!visible)return;
    plane.constant=cap.position.z=-slice*.001;
    if(last===key)return;
    last=key;
    if(!field){
      const size=objects.reduce((sum,{base,obj})=>sum+(base.index?.count||base.attributes.position.count)*(obj.isInstancedMesh?obj.count:1),0);
      field=new T.Float32BufferAttribute(new Float32Array(size*3),3);
      geom.setAttribute('position',field);
    }
    let count=0;
    for(const {obj} of objects) {
      const g=obj.geometry;
      const p=g.attributes.position;
      for(let j=0;j<(obj.isInstancedMesh?obj.count:1);j++) {
        if(obj.isInstancedMesh){obj.getMatrixAt(j,transform);transform.premultiply(obj.matrixWorld)}
        else transform.copy(obj.matrixWorld);
        const length=g.index?.count||p.count;
        for(let i=0;i<length;i++){
          point.fromBufferAttribute(p,g.index?g.index.getX(i):i).applyMatrix4(transform);
          field.setXYZ(count++,point.x,point.y,point.z);
        }
      }
    }
    field.needsUpdate=true;geom.setDrawRange(0,count);
  };
}

function bolts(mesh,meta) {
  const mounts=Object.entries(meta.fasteners).map(([id,f])=>({id,...f,p:vector(f.origin)}));
  const instances=[];
  const point=new T.Vector3();
  for(let i=0;i<mesh.count;i++) {
    const base=new T.Matrix4();
    mesh.getMatrixAt(i,base);
    point.setFromMatrixPosition(base);
    const record=mounts.sort((a,b)=>a.p.distanceToSquared(point)-b.p.distanceToSquared(point))[0];
    if(record.p.distanceTo(point)>.021)throw Error('Missing screw origin');
    const axis=new T.Vector3(...{x:[1,0,0],y:[0,0,-1],z:[0,1,0]}[record.axis.at(-1)]);
    if(record.axis.startsWith('-'))axis.negate();
    instances.push({...record,base,axis,offset:vector(meta.exploded[record.belongs])});
  }
  if(new Set(instances.map(s=>s.id)).size!==mounts.length) throw Error('Screw count changed');
  const dest=new T.Matrix4();
  return frame=>{
    let any=false;
    instances.forEach(({id,axis,base,offset,belongs,p},i)=>{
      const f=frame.screws[id];
      const show=(frame.opacity[belongs]??1)>.25&&frame.mode!=='isolate';
      if(show) {
        any=true;
        const angle=Math.PI*2*config.motion.turns*f;
        dest.makeRotationAxis(axis,angle);
        // Rotate about the screw axis in world space, not the quantization pivot.
        point.setFromMatrixPosition(base).sub(p).applyMatrix4(dest).add(p);
        point.addScaledVector(offset,frame.amounts[belongs]);
        point.addScaledVector(axis,config.motion.extractionMm*f*.001);
        dest.multiply(base).setPosition(point);
      } else dest.makeScale(0,0,0);
      mesh.setMatrixAt(i,dest);
    });
    mesh.visible=any;mesh.instanceMatrix.needsUpdate=true;
  };
}

function subset(entry,id) {
  if(!entry.selections)return entry.base;
  const ranges=entry.selections[id];
  if(!ranges?.length)return null;
  if(!entry.cutouts.has(id)) {
    const g=new T.BufferGeometry(),indices=[];
    for(const [key,value] of Object.entries(entry.base.attributes))g.setAttribute(key,value);
    const array=entry.base.index.array;
    for(let i=0;i<ranges.length;i+=2)for(let k=ranges[i];k<ranges[i+1];k++)indices.push(array[k]);
    g.setIndex(indices);g.computeBoundingSphere();
    entry.cutouts.set(id,g);
  }
  return entry.cutouts.get(id);
}

export async function createRenderer(meta,tier,force,edition,onLost) {
  const {gpu}=config;
  const renderer=new T.WebGPURenderer({alpha:true,antialias:true,stencil:true,forceWebGL:force==='gl'});
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  renderer.onDeviceLost=onLost;
  canvas.addEventListener('webglcontextlost',onLost);
  await renderer.init();
  if(renderer.backend.isWebGLBackend&&!renderer.backend.gl)throw Error('WebGL 2 unavailable');
  const lod=2-tier;
  canvas.dataset.backend=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2';
  canvas.dataset.lod=lod;
  renderer.toneMapping=T.AgXToneMapping;
  renderer.toneMappingExposure=gpu.exposure;
  renderer.setClearColor(0,0);
  const ktx=new T.KTX2Loader().setTranscoderPath(url('vendor/')).setWorkerLimit(tier===1?1:2);
  ktx.detectSupport(renderer);
  const loader=new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder).setKTX2Loader(ktx);
  const [{scene:model},hdri,parts]=await Promise.all([
    loader.loadAsync(url('models/unit-lod'+lod+'.glb')),
    new T.HDRLoader().loadAsync(url('models/studio.hdr')),read('models/pieces-'+lod+'.json')
  ]);
  ktx.dispose();
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.005,20);
  // SMAA resets the clear alpha while preparing its offscreen passes in r187.
  // Restore transparency just for the model pass, including partially faded panels.
  scene.onBeforeRender=r=>r.setClearColor(0,0);
  const group=new T.ClippingGroup();
  group.enabled=false;
  scene.add(group);group.add(model);
  hdri.mapping=T.EquirectangularReflectionMapping;
  // Filter the small reflection map once, before the first interactive frame.
  const reflection=new T.PMREMGenerator(renderer);
  scene.environment=reflection.fromEquirectangular(hdri).texture;
  reflection.dispose();hdri.dispose();
  scene.environmentRotation.y=-3;
  scene.environmentIntensity=gpu.ambient;
  T.RectAreaLightNode.setLTC(T.RectAreaLightTexturesLib.init());
  function light(color,power,x,y,z,w,h,lookY,lookX=0) {
    const l=new T.RectAreaLight(color,power,w,h);
    l.position.set(x,y,z);
    l.lookAt(lookX,lookY,0);scene.add(l);
  }
  light(0xe6f4ff,8.8,-1.8,2.35,1.2,1.45,1.9,.32);
  light(0xfff3df,43,1.25,1.85,-.35,.8,1.5,.54);
  light(0xebf3ff,7.9,.62,.85,2.78,1.41,1.59,.4,.2);
  const opened=T.uniform(0);
  const glass=new T.MeshBasicMaterial({color:edition==='A'?0xb0f2e7:0x14515a,
    transparent:true,opacity:.105,depthWrite:false,toneMapped:false});
  const traces=new T.LineBasicMaterial({color:edition==='plate'?0x73968d:edition==='A'?0xe0fff6:0x152425,
    transparent:true,opacity:.1,depthWrite:false,toneMapped:false});
  const objects=[],roots=[];
  let releaseScrews;
  for(const piece of model.children) {
    let index=0;
    const key=piece.name;
    roots.push({piece,key,home:piece.position.clone(),offset:vector(meta.exploded[key]||[0,0,0])});
    if(piece.isInstancedMesh)releaseScrews=bolts(piece,meta);
    piece.traverse(obj=>{
      if(!obj.isMesh)return;
      const solid=renderer.library.fromMaterial(obj.material.clone());
      solid.outputNode=T.vec4(T.output.rgb.mul(T.mix(T.attribute('_closed','float'),T.float(1),opened)),T.output.a);
      obj.material=solid;
      obj.frustumCulled=false;
      const entry={key,obj,solid,base:obj.geometry,selections:parts[key]?.[index++],cutouts:new Map()};
      objects.push(entry);
    });
  }
  const plane=new T.Plane(new T.Vector3(0,0,-1),0);
  group.clippingPlanes=[plane];
  let stencil;
  const pipeline=new T.RenderPipeline(renderer);
  const view=T.pass(scene,camera);
  const color=view.getTextureNode('output');
  const ambient=T.ao(view.getTextureNode('depth'),null,camera);
  ambient.radius.value=gpu.shadowRadius;
  ambient.thickness.value=.055;
  ambient.resolutionScale=tier===1?.5:.75;
  ambient.samples.value=gpu.samples[tier];
  pipeline.outputNode=T.smaa(T.vec4(color.rgb.mul(ambient.getTextureNode().r),color.a));
  let width=0,height=0,frames=0;
  renderer.info.autoReset=false;

  function resize(slot) {
    const w=slot.clientWidth,h=slot.clientHeight;
    if(!w||!h)return false;
    const ratio=Math.min(gpu.ratio[tier],devicePixelRatio,Math.sqrt(gpu.maxPixels[tier]/(w*h)));
    const tw=Math.round(w*ratio),th=Math.round(h*ratio);
    if(tw!==width||th!==height){
      width=tw;height=th;
      renderer.setSize(width,height,false);
    }
    return true;
  }
  function position(cam) {
    const a=cam.yaw*Math.PI/180,b=cam.pitch*Math.PI/180;
    const focus=vector(cam.focusMm);
    camera.position.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(5).add(focus);
    camera.lookAt(focus);
    camera.right=cam.span*.0005;
    camera.left=-camera.right;
    camera.top=camera.right*height/width;
    camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function render(slot,frame) {
    if(!resize(slot))return false;
    const {amounts,opacity,mode,part}=frame;
    const cutting=mode==='cut',solo=mode==='isolate';
    group.enabled=cutting;
    if(cutting)plane.constant=-frame.slice*.001;
    opened.value=frame.opened;
    position(frame.camera);
    for(const {piece,key,home,offset} of roots){
      piece.position.copy(home).addScaledVector(offset,amounts[key]||0);
      if(key==='fan')piece.rotation.z=frame.fan;
      piece.visible=solo||(opacity[key]??1)>.002;
    }
    releaseScrews(frame);
    for(const item of objects){
      const {obj,key,base,solid}=item;
      if(obj.isInstancedMesh)continue;
      if(item.lines)item.lines.visible=false;
      obj.geometry=base;obj.material=solid;
      obj.visible=(opacity[key]??1)>.002;
      if(solo) {
        const assembly=part.id==='pack';
        const chosen=assembly?meta.groups.pump.includes(key):key===part.group;
        const selected=chosen?(assembly?base:subset(item,part.id)):null;
        obj.visible=!!selected;
        if(selected)obj.geometry=selected;
        if(selected!==base) {
          if(!item.lines) {
            item.lines=new T.LineSegments(new T.EdgesGeometry(base,38),traces);
            item.lines.matrixAutoUpdate=false;
            obj.parent.add(item.lines);
          }
          obj.updateMatrix();
          item.lines.matrix.copy(obj.matrix);
          item.lines.matrixWorldNeedsUpdate=true;
          item.lines.visible=true;
        }
      } else if(mode==='xray'&&!meta.groups.pump.includes(key)&&key!=='evap') {
        obj.material=glass;
      } else if(opacity[key]<.998 && opacity[key]>.002) {
        if(!item.faded) {
          item.faded=solid.clone();
          item.faded.transparent=true;
          item.faded.depthWrite=false;
        }
        item.faded.opacity=opacity[key];obj.material=item.faded;
      }
    }
    scene.updateMatrixWorld(true);
    if(cutting&&!stencil)stencil=makeSection(scene,objects,edition);
    stencil?.(cutting,frame.slice,JSON.stringify(amounts));
    renderer.info.reset();
    if(mode)renderer.render(scene,camera);
    else pipeline.render();
    if(canvas.parentElement!==slot){
      canvas.parentElement?.classList.remove('live');
      slot.append(canvas);
    }
    slot.classList.add('live');
    canvas.dataset.frames=++frames;
    canvas.dataset.draws=renderer.info.render.drawCalls;
    return true;
  }
  return {render,canvas};
}
