// The map stores a material or height code, plus six bits of Cycles shading.
// No survey of the cabinet is implied. Process temperatures come from the R290 row.
import { clamp, one, url, temp } from './shared.js';

function linear(hex) {
  return [1,3,5].map(i=>{
    const v=parseInt(hex.slice(i,i+2),16)/255;
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
  });
}
const toByte=v=>Math.round(255*(v<.0031308?v*12.92:1.055*v**(1/2.4)-.055));
const gamma=Uint8Array.from({length:4097},(_,i)=>toByte(i/4096));
const mix=(x,y,t)=>x+(y-x)*t;
function interpolate(nodes,value) {
  for(let i=1;i<nodes.length;i++){
    const [a,x]=nodes[i-1],[b,y]=nodes[i];
    if(value<=b)return mix(x,y,clamp((value-a)/(b-a)));
  }
  return nodes.at(-1)[1];
}
export function thermalScale(row,colors) {
  const lo=5*Math.floor(row.evap/5),hi=5*Math.ceil(row.states[1].T/5);
  const ramp=colors.map(linear);
  function value(c) {
    const t=clamp((c-lo)/(hi-lo))*(ramp.length-1);
    const i=Math.min(Math.floor(t),ramp.length-2);
    return ramp[i].map((x,k)=>mix(x,ramp[i+1][k],t-i));
  }
  const css=c=>'rgb('+value(c).map(toByte).join(' ')+')';
  return {lo,hi,value,css};
}
export function zones(row,colors,fixed) {
  const {lo,hi,value}=thermalScale(row,colors);
  const [a,b,c,d]=row.states.map(s=>s.T);
  const compression=[a,...row.traces[1].map(s=>s[1]),b].map((t,i,arr)=>[i/(arr.length-1),t]);
  const plate=[[162,c],[197,row.cond],[453,row.cond],[504,(b+row.cond)/2],[553,b]];
  const evaporator=[[55,d],[760,d],[855,a]];
  const signals=[0,a,b,c,d,row.flow];
  const table=new Uint32Array(256*64);
  const bytes=new Uint8Array(table.buffer);
  for(let zone=1;zone<256;zone++) {
    let v=signals[zone];
    if(zone>=224)v=interpolate(evaporator,55+(zone-224)*800/31);
    else if(zone>=160)v=interpolate(plate,162+(zone-160)*391/63);
    else if(zone>=32)v=interpolate(compression,(zone-32)/127);
    const color=fixed[zone]?linear(fixed[zone]):value(v??lo);
    for(let i=0;i<64;i++){
      const index=(zone*64+i)*4;
      for(let j=0;j<3;j++)bytes[index+j]=gamma[Math.round(color[j]*4096*i/63)];
      bytes[index+3]=255;
    }
  }
  return {lo,hi,table};
}
async function load(name) {
  const photo=new Image(),atlas=new Image();
  photo.alt='';atlas.alt='';
  photo.src=url('images/a-'+name+'.webp');
  atlas.src=url('images/zones-'+name+'.webp');
  await Promise.all([photo.decode(),atlas.decode()]);
  const {naturalWidth:w,naturalHeight:h}=atlas;
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(atlas,0,0);
  const pixels=ctx.getImageData(0,0,w,h);
  const offsets=new Uint16Array(w*h),rgba=new Uint32Array(pixels.data.buffer);
  for(let i=0;i<offsets.length;i++)offsets[i]=pixels.data[i*4]*64+pixels.data[i*4+1];
  function colorize(table) {
    for(let i=0;i<offsets.length;i++)rgba[i]=table[offsets[i]];
    ctx.putImageData(pixels,0,0);
  }
  return {photo,canvas,colorize};
}

export function thermalPlate(root,page) {
  const layers=one('.thermal-frame',root),key=one('.thermal-key',root);
  const cache={};
  let active,last,busy,completed;
  const target=[[.48,.5],[.429,.6],[.655,.55],[.337,.413]];
  function show(row,station,t){
    const name=station===1?'coil':'pack';
    const [x,y]=target[station-1];
    const travel=[.75-t,.5-t,t-.5,.5-t][station-1];
    root.style.setProperty('--pin-x',(x+(station===1?Math.sin(4*t*Math.PI)*.14:0))*100+'%');
    root.style.setProperty('--pin-y',(y+travel*[.22,.19,.3,.04][station-1])*100+'%');
    if(active===name&&last===row)return;
    last=row;active=name;
    root.classList.toggle('is-coil',name==='coil');
    if(!cache[name])cache[name]=load(name);
    const revision=busy={};
    cache[name].then(({photo,canvas,colorize})=>{
      if(revision!==busy)return;
      const {table,lo,hi}=zones(row,page.ramp,page.zoneInks);
      colorize(table);
      if(completed!==name)layers.replaceChildren(photo,canvas);
      completed=name;
      key.hidden=false;
      one('b',key).textContent=temp(lo,0);
      one('span',key).textContent=temp(hi,0);
    }).catch(()=>{
      key.hidden=true;
      const im=new Image();
      im.src=url('images/a-'+name+'.webp');im.alt='';
      layers.replaceChildren(im);
    });
  }
  return show;
}
