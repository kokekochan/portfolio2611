import { one, all, choose, clamp, ease, delayFrame, observe, reduced, temp, url } from './shared.js';
import { config } from './config.js';

export function drawing(container) {
  const panel=one('[data-projection]',container);
  const svg=one('.ortho',panel);
  let current=0;
  function show() {
    const narrow=svg.clientWidth<600;
    const multi=current===0&&!narrow;
    const frames= [multi?'-185 -140 2050 1260':'-182 -152 1360 1280','1130 -144 844 1280','-185 -140 1390 710'];
    svg.setAttribute('viewBox',frames[current]);
    // Text remains measurable at phone width, even in a short inspection panel.
    const [,,width,height]=frames[current].split(' ').map(Number);
    const scale=Math.min(svg.clientWidth/width,svg.clientHeight/height);
    svg.style.fontSize=Math.max(34,Math.min(58,11.4/scale))+'px';
    for (const [i,group] of all(':scope > g',svg).entries())group.style.display=current===i||(multi&&i===1)?'':'none';
    const label=one('.view-label',container);
    if(label)label.textContent=[multi?'Vorne und rechts':'Vorne','Rechts','Oben'][current];
    choose(panel,current);
  }
  for(const btn of all('[data-choice]',panel))btn.onclick=()=>{current=Number(btn.dataset.choice);show()};
  const observer=new ResizeObserver(show);
  observer.observe(svg);
  show();
}

function lens(data) {
  const {view,hot,cold}=data;
  const hero=one('.hero-photo'),sensor=one('.probe'),tag=one('.probe-value'),button=one('#infrared');
  const media=matchMedia('(pointer:coarse), (max-width:820px)');
  const pointer=one('.lens-target');
  let [x,y]=view.focus;
  let mode='off';
  function paint() {
    const scale=hero.clientWidth/1920;
    const vars=hero.style;
    vars.setProperty('--u',100*x/1920+'%');
    vars.setProperty('--v',100*y/1080+'%');
    vars.setProperty('--d',200*view.radius/1920+'%');
    vars.setProperty('--x',x*scale+'px');
    vars.setProperty('--y',y*scale+'px');
    vars.setProperty('--ratio',view.magnification);
    vars.setProperty('--r',2*view.radius*scale+'px');
    const low=x<1310;
    const [u,v]=low?view.cold:view.hot;
    const zoom=mode==='lens'&&Math.hypot(u-x,v-y)*view.magnification<=view.radius?view.magnification:1;
    const px=x+(u-x)*zoom;
    const py=y+(v-y)*zoom;
    hero.classList.add('calibrated');
    hero.classList.toggle('cold',low);
    one('g',sensor).setAttribute('transform','translate('+px+' '+py+')');
    one('polyline',sensor).setAttribute('points',px+','+py+' '+(low?'1038,287 946,287':'1618,287 1698,287'));
    one('span',tag).textContent=low?'Verdampfung · R290':'Heißgas · R290';
    one('strong',tag).textContent=temp(low?cold:hot);
  }
  const draw=delayFrame(paint);
  function prepareThermal(){
    for(const plate of hero.querySelectorAll('template[data-thermal-base], template[data-thermal-overlay]')){
      plate.replaceWith(plate.content.cloneNode(true));
    }
  }
  button.addEventListener('pointerenter',prepareThermal,{once:true});
  button.addEventListener('focus',prepareThermal,{once:true});
  function setMode(enabled){
    if(enabled)prepareThermal();
    [x,y]=view.focus;
    mode=enabled ? (media.matches?'whole':'lens') : 'off';
    hero.classList.toggle('whole',mode==='whole');
    hero.classList.toggle('visible-case',!enabled);
    hero.closest('.welcome').classList.toggle('show-heat',enabled);
    button.setAttribute('aria-pressed',String(enabled));
    tag.setAttribute('aria-hidden',String(!enabled));
    paint();
  }
  pointer.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch'||media.matches||mode!=='lens')return;
    const rect=hero.getBoundingClientRect();
    x=clamp(1920*(event.clientX-rect.x)/rect.width,942,1674);
    y=clamp(1080*(event.clientY-rect.y)/rect.height,309,748);
    draw();
  });
  pointer.addEventListener('pointerleave',()=>{[x,y]=view.focus;draw()});
  button.onclick=()=>setMode(mode==='off');
  new ResizeObserver(draw).observe(hero);
  media.addEventListener('change',()=>setMode(mode!=='off'));
  setMode(false);
}

function daylight() {
  const control=one('.light'),plate=one('.studio-passes');
  let images,frame=0,stopped=true;
  function stop(){
    cancelAnimationFrame(frame);
    stopped=true;
    control.setAttribute('aria-pressed','false');
    control.firstChild.textContent='Licht bewegen ';
  }
  function show(t) {
    images.forEach((img,i)=>{img.style.opacity=String(Math.max(0,1-Math.abs(t-i-1)))});
  }
  control.onclick=async()=>{
    if(!stopped){stop();return}
    stopped=false;
    control.setAttribute('aria-pressed','true');
    control.firstChild.textContent='Licht anhalten ';
    if(!images) {
      images=[1,3,5].map(i=>{
        const el=new Image();
        el.alt='';el.src=url('images/light-'+i+'.webp');plate.append(el);
        return el;
      });
      await Promise.all(images.map(im=>im.decode().catch(()=>{})));
    }
    if(stopped)return;
    if(reduced()){show(images[1].style.opacity==='1'?0:2);stop();return}
    const start=performance.now();
    function draw(now){
      const f=clamp((now-start)/config.motion.sweepMs);
      show(4*ease(f));
      if(f<1)frame=requestAnimationFrame(draw);else stop();
    }
    frame=requestAnimationFrame(draw);
  };
  observe(plate,visible=>{if(!visible)stop()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
}
export function front(data) {
  if(data.edition==='A')lens(data);
  if(data.edition==='B')drawing(one('.hero'));
  if(data.edition==='C')daylight();
}
