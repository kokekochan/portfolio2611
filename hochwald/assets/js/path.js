import { one, url, clamp, ease, unit, reduced } from './shared.js';
import { project, atStep } from './mechanics.js';
import { thermalScale } from './thermal.js';

// Points on pipes come from the beveled tubes in Blender. Dashed regions across
// a vessel represent the process, without suggesting a measured internal duct.
export function paths(r) {
  return [
    {supply:[r.flash.at(-1),r.coil2[0]],zone:r.coil2,
      next:[r.coil2.at(-1),...r.gasToValve,...r.suction,...r.toCompressor]},
    {supply:r.toCompressor,
      zone:[r.toCompressor.at(-1),[219,-46,222],[219,-46,154],[242,-46,129],[266,-46,154],[266,-46,320],r.hotGas[0]],
      next:[...r.hotGas,...r.toPlate]},
    {supply:r.toPlate,zone:[r.toPlate.at(-1),[432,8,553],[432,8,175],r.liquid[0]],next:r.liquid},
    {supply:r.liquid.slice(-11),zone:[r.liquid.at(-1),r.flash[0]],next:r.flash}
  ];
}
function measure(points){
  const distances=[0];
  for(let i=1;i<points.length;i++){
    const [x,y,z]=points[i].map((v,j)=>v-points[i-1][j]);
    distances.push(distances.at(-1)+Math.hypot(x,y,z));
  }
  const length=distances.at(-1);
  function pointAt(t) {
    const d=clamp(t)*length;
    let a=0,b=points.length-1;
    while(b-a>1){
      const m=(a+b)>>1;
      if(distances[m]<d)a=m;else b=m;
    }
    const f=(d-distances[a])/(distances[b]-distances[a]||1);
    return points[a].map((x,i)=>x+f*(points[b][i]-x));
  }
  return {pointAt,length};
}
const projected=(cam,p)=>project(cam,p,640/540).map((v,i)=>+(v*(i?540:640)).toFixed(2));
const path=(cam,points)=>'M'+points.map(p=>projected(cam,p).join(',')).join('L');
const track=(el,cam,p)=>el.setAttribute('transform','translate('+projected(cam,p).join(' ')+')');

export function pathCamera(reference,station,zone,t) {
  if(reduced())return reference;
  const f=ease(t);
  const target=zone.pointAt(f);
  const a=station===1?.49:station===4?.71:.55;
  const pull=Math.sin(Math.PI*f);
  return {...reference,
    span:reference.span*(1-.46*a-.27*pull),
    focusMm:reference.focusMm.map((x,i)=>x+(target[i]-x)*a),
    yaw:reference.yaw+(f-.5)*(station===2?47:26),
    pitch:reference.pitch+8*pull};
}
export function plumbing(page,viewer,redraw) {
  const box=one('.route-shot'),slot=one('#path-3d'),svg=one('#route');
  const plate=one('.route-plate'),caption=one('.route-caption.pro');
  let meta,loading,parts,active,current,pipe,arc,zone,pathsOnPage,particles,marker,last,colors;
  function refresh(row,station) {
    active=station;current=row;
    pipe=parts[station-1];
    if(page.edition==='A')colors=thermalScale(row,page.ramp);
    const photo=new Image();
    photo.alt='';photo.src=url('units/path-'+station+'.webp');plate.replaceChildren(photo);
    zone=measure(pipe.zone);arc=measure([...pipe.supply,...pipe.zone,...pipe.next]);
    const n=clamp(Math.round(arc.length/88),10,56);
    svg.innerHTML=`<g fill="none" stroke="#111a16" stroke-opacity=".84" stroke-linecap="round" stroke-linejoin="round">
      ${['supply','zone','next'].map(group=>`<g><path stroke-width="9"/><path stroke-width="4.3" stroke-opacity="1" ${group==='zone'&&station!==1?'stroke-dasharray="6 6"':''}/></g>`).join('')}
      <g fill="#fffbed" stroke-width="2.1">${'<circle r="4.1"/>'.repeat(n)}</g>
      <g stroke-opacity="1" stroke-width="2.8" data-current=""><circle r="13" stroke="white"/><circle r="7" stroke="white"/></g>
    </g>`;
    const g=svg.firstElementChild.children;
    pathsOnPage=['supply','zone','next'].map((key,i)=>({target:g[i],points:pipe[key]}));
    particles=Array.from(g[3].children);marker=g[4];
    const before=row.states[(station+2)%4].T,after=row.states[station-1].T;
    pathsOnPage.forEach(({target},i)=>target.lastElementChild.setAttribute('stroke',
      colors?colors.css(i===0?before:i===1?(before+after)/2:after):i===0?'#fff':'var(--hot)'));
    caption.textContent='Schema · '+unit(row.balance.massFlowGs,'g/s',1);
    last=null;
  }
  function show(row,station,t,s,travel) {
    if(!meta) {
      if(!loading) {
        caption.textContent='Leitungsweg lädt …';
        loading=viewer.data().then(data=>{meta=data;parts=paths(meta.routes);redraw()})
          .catch(()=>{caption.textContent='Leitungsdaten fehlen. Bitte wählen Sie den Schnitt.'});
      }
      return;
    }
    if(row!==current||station!==active)refresh(row,station);
    const ref=meta.paths[station-1];
    let camera=ref;
    if(viewer.active) {
      const frame=atStep(meta,0);
      frame.camera=pathCamera(ref,station,zone,t);
      for(const key of Object.keys(frame.opacity).concat(meta.groups.air,meta.groups.power,meta.groups.pump)){
        frame.opacity[key]=Number(ref.groups.includes(key));
      }
      frame.opened=1;
      if(viewer.show(slot,frame))camera=frame.camera;
    }
    if(last!==camera){
      for(const {points,target} of pathsOnPage) {
        const d=path(camera,points);
        for(const element of target.children)element.setAttribute('d',d);
      }
      last=camera;
    }
    const count=particles.length,offset=travel*1830/arc.length;
    particles.forEach((g,i)=>track(g,camera,arc.pointAt((i/count+offset)%1)));
    const p=zone.pointAt(t);
    track(marker,camera,p);
    marker.firstElementChild.setAttribute('fill',colors?colors.css(s.T):'var(--hot)');
    marker.lastElementChild.setAttribute('fill','#131916');
    box.dataset.progress=t.toFixed(5);
    box.dataset.station=station;
  }
  return {show,hide:()=>viewer.release(slot)};
}
