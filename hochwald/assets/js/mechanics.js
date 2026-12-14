// Public coordinates match the Blender model in mm (x right, y rear, z up).
import { config } from './config.js';
import { clamp, ease } from './shared.js';
const {release}=config.motion;
const mix=(a,b,t)=>a+(b-a)*t;
const delta=(a,b)=>((b-a+540)%360)-180;

export function interpolate(a,b,t) {
  return {yaw:a.yaw+delta(a.yaw,b.yaw)*t, pitch:mix(a.pitch,b.pitch,t),
    span:mix(a.span,b.span,t), focusMm:a.focusMm.map((x,i)=>mix(x,b.focusMm[i],t))};
}

export function assembled(meta,pose) {
  const values={};
  for (const name in meta.exploded) {
    const index=meta.covers.findIndex(p=>p.id===name);
    values[name]=Number(index===-1?!!pose.open:index<pose.panels);
  }
  return values;
}

function visible(meta,pose,name) {
  if(pose.focus==='pump')return Number(meta.groups.pump.includes(name));
  if(pose.focus==='inside')return Number(!meta.covers.some(p=>p.id===name));
  return 1;
}

// Mechanical progress is reversible. Each bank of screws has fully withdrawn
// before its owner moves, including both banks on the outlet grille.
export function atStep(meta,position) {
  const i=Math.min(8,Math.floor(position));
  const a=meta.poses[i],b=meta.poses[i+1];
  const t=position-i, f=ease(t);
  const camera=interpolate(a,b,i===8?ease(t/.84):f);
  const from=assembled(meta,a),to=assembled(meta,b);
  const amounts={},opacity={},screws={};
  const turn=release*(i===3?1.32:1);
  const slide=ease((t-turn)/(1-turn));
  for (const key of Object.keys(meta.anchors).concat(Object.keys(from),'frame')) {
    if (key in from)amounts[key]=mix(from[key],to[key],i<5?slide:f);
    const v1=visible(meta,a,key),v2=visible(meta,b,key);
    // Clear the long cover panels before the camera moves inside. On the way
    // out wait for room around the grille, also during reverse scrolling.
    const outer=meta.covers.some(cover=>cover.id===key);
    const duration=outer?.32:.44;
    opacity[key]=v1===v2?v1:v1?1-ease(t/duration):ease((t-1+duration)/duration);
  }
  for(const [id,s] of Object.entries(meta.fasteners)){
    const banks=meta.covers.find(p=>p.id===s.belongs).screws.length;
    screws[id]=mix(from[s.belongs],to[s.belongs],ease(t/turn*banks-s.stage));
  }
  if(i>=6)camera.span*=1+Math.sin(Math.PI*f)*.14; // room for the diagonal during the orbit
  return {camera,amounts,opacity,screws,fan:i===0?ease(t)*Math.PI*2:0,opened:clamp(position)};
}

export function inspectPose(meta,part,amount) {
  const pose=meta.poses.find(p=>p.id===part.shot)||meta.poses[0];
  const camera=interpolate(meta.poses[0],meta.poses[9],amount);
  camera.yaw=pose.yaw;
  camera.pitch=pose.pitch;
  return camera;
}

export function inspectScene(meta,cam,amount,mode,part,slice,focus) {
  const frame=atStep(meta,0);
  frame.camera=cam;
  frame.mode=mode;frame.part=part;frame.slice=slice;
  for (const key in frame.amounts)frame.amounts[key]=amount;
  // Free spread is an inspection state. Keep all screws clear of their panels.
  for (const key in frame.screws)frame.screws[key]=Math.min(1,amount*5);
  frame.opened=mode?1:clamp(amount*5);
  if(focus) {
    const pose=meta.poses.find(p=>p.id===part.shot);
    // A selected assembly already has its covers removed even at zero spread.
    frame.opened=Number(!!(pose.open||pose.panels));
    Object.assign(frame.amounts,assembled(meta,pose));
    for (const key in frame.opacity)frame.opacity[key]=visible(meta,pose,key);
    for(const [key,bolt] of Object.entries(meta.fasteners))frame.screws[key]=frame.amounts[bolt.belongs];
  }
  return frame;
}
export function anchor(meta,id,frame) {
  const item=meta.parts.find(p=>p.id===id);
  const point=meta.anchors[item?.pin||id];
  const key=item?.group||id;
  const offset=meta.exploded[key];
  return offset?point.map((v,i)=>v+offset[i]*(frame.amounts[key]||0)):point;
}
export function project(camera,point,ratio=1536/1080) {
  const rad=Math.PI/180;
  const a=camera.yaw*rad,b=camera.pitch*rad;
  const [x,y,z]=point.map((v,k)=>v-camera.focusMm[k]);
  const u=x*Math.cos(a)+y*Math.sin(a);
  const v=(y*Math.cos(a)-x*Math.sin(a))*Math.sin(b)+z*Math.cos(b);
  return [.5+u/camera.span,.5-ratio*v/camera.span];
}
// The same orthographic crop is used by the interactive tool and by its
// prerecorded isolation plate. A small sensor needs a different field of view.
export function isolated(meta,part) {
  return meta.isolation[part.id];
}
export function fallbackTool(meta,mode,id,slice=0){
  const part=meta.parts.find(p=>p.id===id)||meta.parts[0];
  const camera=mode==='isolate'?isolated(meta,part):meta.poses[0];
  return inspectScene(meta,camera,0,mode,part,slice,false);
}
