import { one, all, choose, clamp, two, reduced, delayFrame, observe, url } from './shared.js';
import { atStep, anchor, project } from './mechanics.js';
import { config } from './config.js';

// Resting label positions in the camera plate. The attachment point travels
// with its mesh. Keep labels on the same side of one another during the orbit.
const layout={
  closed:[[.12,.26],[.88,.75]], lid:[[.24,.05]], right:[[.89,.89]],
  front:[[.10,.42]], grille:[[.12,.31],[.73,.80]], left:[[.19,.14]],
  core:[[.16,.11],[.17,.82],[.86,.94],[.86,.03]],
  pack:[[.84,.85],[.18,.88],[.19,.12],[.16,.47],[.85,.29]],
  back:[[.2,.9],[.16,.44],[.74,.11],[.87,.66]],
  spread:[[.109,.32],[.41,.84],[.32,.04],[.86,.11],[.835,.914]]
};

function callouts(page) {
  const box=one('#pins'),leaders=one('#leaders'), ids=Object.keys(page.legend);
  let items=[],shot,w,h,resting=false;
  // Build once. Only the active pose belongs in the tab order.
  const groups=new Map(page.poses.map(pose=>[pose,pose.pins.map((id,i)=>{
      const button=document.createElement('button');
      const name=page.legend[id],no=two(ids.indexOf(id)+1);
      button.type='button';button.className='pin';button.dataset.part=id;
      button.title=name;
      button.setAttribute('aria-label',no+' · '+name);
      button.setAttribute('aria-haspopup','dialog');
      button.innerHTML='<span class="no">'+no+'</span><span class="long"></span>';
      button.lastElementChild.textContent=name;
      const symbol=document.createElementNS(leaders.namespaceURI,'g');
      symbol.innerHTML='<polyline/><g><circle r="6" class="target"/><circle r="3" class="point"/></g>';
      return {id,button,symbol,pref:layout[pose.id][i],line:symbol.firstElementChild,point:symbol.lastElementChild};
  })]));
  function refresh(pose) {
    if(pose===shot)return;
    const focused=box.contains(document.activeElement);
    shot=pose;
    items=groups.get(pose);
    resting=false;
    box.replaceChildren(...items.map(item=>item.button));
    leaders.replaceChildren(...items.map(item=>item.symbol));
    if(focused)items[0].button.focus({preventScroll:true});
  }
  function arrange(){
    w=box.clientWidth;h=box.clientHeight;
    if(!w||!h)return;
    resting=false;
    box.classList.toggle('compact',w<656);
    // Batch the width reads at resize, never between scroll updates.
    const all=[...groups.values()].flat();
    const detached=all.filter(item=>!item.button.isConnected);
    box.append(...detached.map(item=>item.button));
    for(const label of all){
      label.width=label.button.offsetWidth;
      label.height=label.button.offsetHeight;
    }
    for(const item of detached)item.button.remove();
    for(const group of groups.values())place(group);
  }
  function place(group){
    const used=[];
    for(const label of group) {
      const {width,height}=label;
      const x=clamp(label.pref[0]*w,width/2+6,w-width/2-6);
      const y0=clamp(label.pref[1]*h,height/2+5,h-height/2-5);
      let y=y0;
      for(let j=0;j<=12;j++){
        y=clamp(y0+(j%2?1:-1)*Math.ceil(j/2)*(height+6),height/2+5,h-height/2-5);
        if(used.every(l=>Math.abs(l.x-x)>(l.width+width)/2+5||Math.abs(l.y-y)>(l.height+height)/2+5))break;
      }
      used.push({x,y,width,height});
      Object.assign(label,{x,y});
      label.button.style.transform=`translate(${x-width/2}px,${y-height/2}px)`;
    }
  }
  function draw(meta,frame,fade=1) {
    if(!w||!h||(!frame&&resting))return;
    resting=!frame;
    const opacity=String(clamp(fade).toFixed(2));
    leaders.style.opacity=box.style.opacity=opacity;
    for(const {id,line,point,x,y,width,height} of items) {
      const [u,v]=frame?project(frame.camera,anchor(meta,id,frame),w/h):shot.pinUV[id];
      const a=u*w,b=v*h;
      const edgeX=x+clamp(a-x,-width*.4,width*.4);
      const edgeY=y+clamp(b-y,-height*.4,height*.4);
      const side=Math.sign(a-x);
      const elbow=edgeX+side*Math.min(Math.abs(a-edgeX)*.53,w*.059);
      point.setAttribute('transform',`translate(${a} ${b})`);
      line.setAttribute('points',`${a},${b} ${elbow},${edgeY} ${edgeX},${edgeY}`);
    }
  }
  return {refresh,arrange,draw};
}

function stills(edition) {
  const layers=one('#layers');
  const folder=edition==='B'?'plans/':'units/';
  const cache=new Map([['closed',one('img',layers)]]);
  const details=all('[data-macro]');
  let target;
  function image(id) {
    if(cache.has(id))return cache.get(id);
    const element=new Image();
    element.alt='';element.className='still';
    element.src=url(folder+id+'.webp');
    cache.set(id,element);
    return element;
  }
  function show(pose,i) {
    const macro=details[i];
    if(macro&&!macro.firstChild){
      const name=macro.dataset.macro;
      const img=new Image();
      img.src=url('images/'+({grille:'c-detail',compressor:'c-macro'}[name]||'zoom-'+name)+'.webp');
      img.alt='';
      macro.append(img);
    }
    const next=image(pose.id);
    if(target===next)return;
    target=next;
    if(!next.isConnected)layers.append(next);
    next.decode().then(()=>{
      if(target!==next)return;
      for(const img of layers.children)img.classList.toggle('current',img===next);
    }).catch(()=>{});
  }
  return show;
}

export function disassemble(page,viewer) {
  const section=one('#technik'),panel=one('.stick'),slot=one('#stage-3d');
  const steps=one('.steps'),buttons=all('button',steps),copy=all('.step-copy');
  const back=one('#back'),forth=one('#forth'),next=one('.step-next');
  const {stepMs,pinTransition}=config.motion;
  const labels=callouts(page),plates=stills(page.edition);
  const preset=new URLSearchParams(location.search).get('step');
  let chosen=-1,position=/^[0-9]$/.test(preset)?Number(preset):0;
  let visible=false,near=false,meta,animation=0,base=0,start=position;
  let last=0,run=0;
  function caption(i) {
    if(chosen===i)return;
    // The static document shows step zero, including on a deep link to another step.
    const previous=chosen<0?0:chosen;
    if(previous!==i)copy[previous].hidden=true;
    chosen=i;
    const pose=page.poses[i];
    choose(steps,i);
    copy[i].hidden=false;
    back.disabled=i===0;
    const forwardFocus=document.activeElement===forth;
    const nextFocus=document.activeElement===next;
    forth.hidden=i===9;next.hidden=i!==9;
    if(forwardFocus&&forth.hidden)next.focus({preventScroll:true});
    if(nextFocus&&next.hidden)forth.focus({preventScroll:true});
    if(document.activeElement===back&&back.disabled)buttons[0].focus({preventScroll:true});
    if(near||i)plates(pose,i);
    labels.refresh(pose);
  }
  function render(t=position) {
    position=clamp(t,0,9);
    const step=Math.round(position);
    caption(step);
    const frame=meta&&viewer.active&&visible&&!document.hidden&&atStep(meta,position);
    if(frame&&viewer.show(slot,frame)){
      const proximity=(.49-Math.abs(position-step))/pinTransition;
      labels.draw(meta,frame,proximity);
    }else labels.draw();
  }
  function resize() {
    const was=section.classList.contains('is-pinned');
    const pin=!reduced() && !matchMedia('(max-width:720px) and (max-height:740px)').matches
      && panel.offsetHeight<=innerHeight+1-one('#head').offsetHeight;
    section.classList.toggle('is-pinned',pin);
    if(!pin||!was)section.style.removeProperty('--run');
    run=pin?Math.max(0,section.offsetHeight-panel.offsetHeight):0;
    labels.arrange();render();
  }
  function distance() {
    return Math.max(0,one('#head').offsetHeight-section.getBoundingClientRect().top);
  }
  function jump(i,user=true) {
    const to=clamp(i,0,9),from=position;
    cancelAnimationFrame(animation);
    base=last=distance();start=to;
    if(section.classList.contains('is-pinned')){
      // A direct jump does not leave several empty screens after the last step.
      section.style.setProperty('--run',Math.round(base+(9-to)*clamp(innerHeight*.483,255,545))+'px');
      run=Math.max(0,section.offsetHeight-panel.offsetHeight);
    }
    if(user&&!run&&innerWidth<=720){
      // A direct selection can originate below the drawing on a short phone.
      const bounds=slot.getBoundingClientRect();
      if(bounds.top<one('#head').offsetHeight||bounds.bottom>innerHeight)slot.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    if(!viewer.active||reduced()||Math.abs(from-to)>1.01)return render(to);
    const began=performance.now();
    function animate(now) {
      const t=clamp((now-began)/stepMs);
      if(!visible||document.hidden||reduced())return render(to);
      render(from+(to-from)*t);
      if(t<1)animation=requestAnimationFrame(animate);
    }
    animation=requestAnimationFrame(animate);
  }
  function scroll() {
    if(!run||!visible||document.hidden)return;
    const at=Math.min(run,distance());
    if(Math.abs(at-last)<1)return;
    last=at;
    cancelAnimationFrame(animation);
    const t=at<base?start*at/Math.max(1,base):
      start+(9-start)*clamp((at-base)/Math.max(1,run-base)*1.07-.035);
    // Pause briefly at each still. The mechanical release order is the same in reverse.
    const n=Math.floor(t);
    const value=n+clamp((t-n-.07)/.86);
    if(Math.abs(value-position)>.0001)render(value);
  }
  for(const [i,button] of buttons.entries())button.onclick=()=>jump(i);
  back.onclick=()=>jump(chosen-1);
  forth.onclick=()=>jump(chosen+1);
  steps.onkeydown=e=>{
    const i=buttons.indexOf(e.target);
    const t=({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:9})[e.key];
    if(t==null||e.altKey||e.ctrlKey)return;
    e.preventDefault();
    buttons[clamp(t,0,9)].focus({preventScroll:true});
    jump(t);
  };
  const sync=delayFrame(scroll);
  const reflow=delayFrame(resize);
  addEventListener('scroll',sync,{passive:true});
  addEventListener('resize',reflow);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',reflow);
  document.fonts.ready.then(reflow);
  new ResizeObserver(reflow).observe(slot);
  viewer.onChange(()=>{if(visible)render()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible)render()});
  for(const dlg of all('dialog'))dlg.addEventListener('close',()=>{if(visible)render()});
  resize();
  if(position>0)jump(position,false);
  observe(panel,value=>{
    visible=value;
    if(!value){viewer.release(slot);return}
    scroll();render();
  });
  const preload=observe(section,async value=>{
    if(!value)return;
    preload.disconnect();near=true;
    plates(page.poses[chosen],chosen);
    if(document.readyState!=='complete')await new Promise(r=>addEventListener('load',r,{once:true}));
    viewer.auto();
    try{meta=await viewer.data();if(visible)render()}catch{/* Saved views remain available. */}
  },'240px');
  return ()=>page.poses[chosen].pins[0];
}
