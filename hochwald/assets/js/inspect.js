import { one, all, choose, clamp, two, num, url, delayFrame } from './shared.js';
import { attachDialog, progress } from './navigation.js';
import { drawing } from './front.js';
import { anchor, project, inspectScene, inspectPose, isolated, assembled } from './mechanics.js';

const ratio=1536/1080;
const plates=[-205,-155,-105,-55,0,55,105,155,205];
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/ß/g,'ss').replace(/[\W_]+/g,'');
const setRange=(el,v)=>{el.value=v;progress(el)};
function nearest(numbers,value) {
  return numbers.reduce((a,b)=>Math.abs(a-value)<=Math.abs(b-value)?a:b);
}

export function inspect(page,viewer,selection) {
  const dialog=one('#explorer'),open=attachDialog(dialog),group=one('.tools',dialog);
  const model=one('#inspect-model'),sheet=one('#inspect-sheet'),slot=one('#inspect-3d');
  const stage=one('.rotate-stage'),base=one('.inspection-fallback'),dot=one('.locator');
  const query=one('#query'),list=one('.catalogue'),status=one('#inspector-status');
  const entries=all('[data-part-id]',list);
  const modes=one('.model-modes'),scale=one('#explode'),slice=one('#slice');
  const note=one('.selected-part'),info=one('div',note);
  const fallbackFolder=page.edition==='B'?'plans/':'units/';
  let meta,part,fixed,mode='',drag,rotation,tilt,zoom,pose,source,loadingId;
  let previous=0;
  const amount=()=>Number(scale.value)/100;
  const depth=()=>Number(slice.value);
  const names=entries.map(e=>fold(e.textContent));
  const tools=all('[data-choice]',group);
  const presentation=one('.source-note a').getAttribute('href');
  function filter() {
    const term=fold(query.value);
    let count=0;
    for(const [i,entry] of entries.entries()){
      entry.hidden=!names[i].includes(term);
      if(!entry.hidden)count++;
    }
    one('.no-results',list).hidden=count>0;
    list.scrollTop=0;
  }
  query.oninput=filter;
  query.onkeydown=e=>{
    if(e.key==='ArrowDown'||e.key==='Enter'){
      e.preventDefault();
      entries.find(x=>!x.hidden)?.focus();
    }
    if(e.key==='Escape'&&query.value){
      e.preventDefault();e.stopPropagation();query.value='';filter();
    }
  };
  function picture(path) {
    if(source===path)return;
    const im=new Image();
    source=path;
    im.alt='';im.src=url(path+'.webp');
    im.decode().then(()=>{
      if(path===source)base.replaceChildren(im);
    }).catch(()=>{if(path===source)status.textContent='Ansicht fehlt. Die Bauteilliste bleibt erreichbar.'});
  }
  function mark(u,v) {
    dot.hidden=!Number.isFinite(u)||u<.012||v<.012||u>.988||v>.988;
    if(dot.hidden)return;
    dot.style.left=u*100+'%';dot.style.top=v*100+'%';
  }
  function fallback(w,h) {
    let shot=pose;
    if(mode) {
      const file=mode==='cut'?'cut-'+plates.indexOf(nearest(plates,depth())):mode==='isolate'?'isolate-'+part.id:'xray';
      picture('inspection/'+file);
    }else{
      if(!fixed){
        const index=Math.round(amount()*6);
        shot=meta.poses[[0,1,2,3,4,5,9][index]];
      }
      if(rotation) {
        const choices=[0,3,6,7,8,10];
        const steps=Math.round(rotation/22.5);
        const first=Math.max(0,choices.indexOf(meta.poses.indexOf(shot)));
        shot=meta.poses[choices[((first+steps)%choices.length+choices.length)%choices.length]];
      }
      picture(fallbackFolder+shot.id);
    }
    const sw=Math.min(w,h*ratio),sh=sw/ratio;
    base.style.width=sw+'px';base.style.height=sh+'px';
    const [u,v]=project(shot,anchor(meta,part.id,{amounts:assembled(meta,shot)}));
    const show=!mode&&fixed&&shot===pose;
    const x=show?u:.5,y=show?v:.5;
    const tx=clamp((.5-x)*sw*zoom,-sw*(zoom-1)/2,sw*(zoom-1)/2);
    const ty=clamp((.5-y)*sh*zoom,-sh*(zoom-1)/2,sh*(zoom-1)/2);
    base.style.transform=`translate(${tx}px,${ty}px) scale(${zoom})`;
    if(show)mark(.5+((u-.5)*sw*zoom+tx)/w,.5+((v-.5)*sh*zoom+ty)/h);
    else dot.hidden=true;
    status.textContent=viewer.loading?'3D lädt. Die Einzelansichten bleiben verfügbar.':
      mode==='cut'?'Schnitt · '+num(nearest(plates,depth()))+' mm · neun Schnittlagen im Modell':
      mode==='isolate'?'Einzelansicht · '+part.label:mode==='xray'?'Einzelansicht · Röntgen':
      'Einzelansichten · Pfeile wechseln die Perspektive. Positionen im Inneren geschätzt.';
  }
  function render() {
    if(!dialog.open||!meta||model.hidden||document.hidden||!part)return;
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    const v=amount();
    const focus=fixed&&!mode;
    const reference=mode==='isolate'?isolated(meta,part):
      focus?pose:inspectPose(meta,meta.parts[0],v);
    const camera={...reference};
    if(!focus&&mode!=='isolate')camera.yaw=meta.poses[0].yaw+v*61;
    camera.span*=Math.max(1,w/h/ratio)/zoom;
    camera.yaw+=rotation;
    camera.pitch=clamp(camera.pitch+tilt,-82,87);
    const frame=inspectScene(meta,camera,v,mode,part,depth(),focus);
    if(mode==='isolate') {
      const target=anchor(meta,part.id,frame);
      camera.focusMm=target.map((x,j)=>x+reference.focusMm[j]-meta.anchors[part.pin][j]);
    }
    if(viewer.show(slot,frame)){
      status.textContent='3D · Ziehen zum Drehen, Plus und Minus zum Zoomen. Positionen im Inneren geschätzt.';
      if(focus)mark(...project(camera,anchor(meta,part.id,frame),w/h));
      else dot.hidden=true;
    }else fallback(w,h);
    slice.setAttribute('aria-valuetext',num(viewer.active?depth():nearest(plates,depth()))+' Millimeter');
    scale.setAttribute('aria-valuetext',fixed&&!mode?'Bauteilansicht':scale.value+' Prozent');
  }
  const draw=delayFrame(render);
  function tool(name) {
    const modelVisible=name==='model';
    choose(group,name);
    model.hidden=!modelVisible;sheet.hidden=modelVisible;
    if(modelVisible)draw();
    else{
      viewer.release(slot);
      if(!sheet.childElementCount){
        sheet.append(one('#sheet').content.cloneNode(true));
        drawing(sheet);
      }
      status.textContent='Orthogonale Projektion · alle Maße in Millimetern';
    }
  }
  function orient() {
    rotation=tilt=0;zoom=1;
  }
  function setMode(name) {
    mode=name;
    choose(modes,name);
    one('.cut-control').hidden=name!=='cut';
    orient();
    draw();
  }
  function reset() {
    fixed=false;
    setRange(scale,0);setRange(slice,-20);
    setMode('');
    tool('model');
  }
  function select(index,openFromPage=false) {
    if(!meta)return;
    part=meta.parts[index];
    pose=meta.poses.find(p=>p.id===part.shot);
    const entry=entries[index];
    one('h3',note).textContent=two(index+1)+' · '+part.label;
    one('p',note).textContent=part.description;
    const ref=document.createElement('a');
    ref.href=presentation;
    ref.textContent='Anleitung, S. '+[part.page,part.extra].filter(Boolean).join(' und ');
    info.replaceChildren(part.fact+' ',ref);
    entries.forEach(b=>b.setAttribute('aria-pressed',String(b===entry)));
    fixed=true;orient();
    setRange(scale,0);
    if(mode!=='isolate')setMode('');
    if(openFromPage) {
      list.scrollTop=entry.offsetTop-entries[0].offsetTop;
    }else{
      tool('model');
      if(getComputedStyle(one('.investigate')).display==='block'){
        dialog.scrollTop=0;
        stage.focus({preventScroll:true});
      }
    }
    draw();
  }
  function transform(dx,dy,k) {
    if(!meta)return;
    if(!viewer.active&&!viewer.failed&&(dx||dy)){
      if(mode)setMode('');
      viewer.enable();
    }
    if(viewer.failed&&mode&&(dx||dy))setMode('');
    rotation+=dx;tilt=clamp(tilt+dy,-90,83);zoom=clamp(zoom*k,1,4.4);
    draw();
  }
  stage.onpointerdown=e=>{
    if(e.button||!e.isPrimary)return;
    stage.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  stage.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    transform((drag.x-e.clientX)*.42,(e.clientY-drag.y)*.32,1);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  stage.onlostpointercapture=()=>{drag=undefined};
  stage.onwheel=e=>{
    if(e.ctrlKey||e.metaKey||stage!==document.activeElement)return;
    e.preventDefault();
    transform(0,0,e.deltaY<0?1.12:1/1.12);
  };
  stage.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const change={ArrowLeft:[-22.5,0,1],ArrowRight:[22.5,0,1],ArrowUp:[0,12,1],ArrowDown:[0,-12,1],
      '+':[0,0,1.24],'=':[0,0,1.24],'-':[0,0,1/1.24]}[e.key];
    if(change){e.preventDefault();transform(...change)}
  };
  for(const b of all('[data-orbit]'))b.onclick=()=>transform(Number(b.dataset.orbit)*22.5,0,1);
  for(const b of all('[data-scale]'))b.onclick=()=>transform(0,0,1.24**Number(b.dataset.scale));
  for(const b of tools)b.onclick=()=>tool(b.dataset.choice);
  for(const b of all('button',modes))b.onclick=()=>{
    fixed=false;
    setMode(mode===b.dataset.choice?'':b.dataset.choice);
    if(mode)viewer.enable();
  };
  scale.oninput=()=>{
    fixed=false;
    if(!viewer.active&&mode)setMode('');
    viewer.enable();draw();
  };
  slice.oninput=draw;
  one('#reset-model').onclick=reset;
  entries.forEach((b,i)=>{b.onclick=()=>select(i)});
  new ResizeObserver(draw).observe(stage);
  document.addEventListener('visibilitychange',draw);
  viewer.onChange(draw);
  async function launch(key) {
    if(dialog.open)return;
    const ticket=++previous;
    query.value='';filter();
    open();
    reset();
    if(key==='drawing')tool(key);
    loadingId=key;
    try{meta=await viewer.data()}catch{
      status.textContent='Bauteildaten derzeit nicht erreichbar. Die Maßzeichnung bleibt verfügbar.';
      tool('drawing');
      return;
    }
    if(!dialog.open||ticket!==previous)return;
    const current=!loadingId||loadingId==='drawing'?selection():loadingId;
    select(Math.max(0,meta.parts.findIndex(p=>p.id===current)),true);
    if(!key){fixed=false;draw()}
  }
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('button[data-part]');
    if(trigger)launch(trigger.dataset.part);
  });
  dialog.addEventListener('close',()=>{viewer.release(slot);drag=undefined});
  if(new URLSearchParams(location.search).get('tool')==='drawing'){
    const show=()=>{one('[data-part=drawing]').focus({preventScroll:true});launch('drawing')};
    if(document.readyState==='complete')show();
    else addEventListener('load',show,{once:true});
  }
}
