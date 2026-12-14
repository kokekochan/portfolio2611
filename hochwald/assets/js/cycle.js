import { one, all, read, choose, reduced, delayFrame, clamp, temp, unit, num, observe, url } from './shared.js';
import { config } from './config.js';
import { progress } from './navigation.js';
import { cycleAt, drawPH, stations } from './pressure-enthalpy.js';
import { diagrams } from './sections.js';
import { thermalPlate } from './thermal.js';
import { plumbing } from './path.js';

const set=(el,v)=>{if(el.textContent!==v)el.textContent=v};
const box=id=>document.getElementById(id);
const value=(id,v)=>set(box(id),v);
const pressed=group=>one('[aria-pressed=true]',group)?.dataset.choice;
const select=(key,values,defaultValue)=>values.includes(key)?key:defaultValue;

function reversal() {
  const panel=one('.reversal .switch'),valve=box('reverse');
  const notes={
    heat:'Im Heizbetrieb fließt das heiße Gas zum Wärmetauscher am Heizwasser. Die Außenluft liefert Wärme.',
    cool:'Zum Kühlen fließt das heiße Gas nach draußen. Das Wasser gibt Wärme an das Kältemittel ab, das sie ins Freie bringt.',
    ice:'Zum Abtauen kehrt sich der Kreis kurz um. Wärme aus der Heizungsanlage taut das Eis an den Lamellen. Danach heizt die Anlage weiter.'
  };
  valve.innerHTML=`
    <defs><pattern id="bridge" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path d="M1 0V6" stroke="currentColor" stroke-width=".92"/></pattern></defs>
    <g fill="currentColor" text-anchor="middle" font-size="16">
      <text x="145" y="17">Vom Kompressor</text>
      <text x="145" y="210">Zum Kompressor</text>
      <text x="31" y="177">Luft</text><text x="254" y="177">Wasser</text>
    </g>
    <g fill="none" stroke="currentColor" stroke-width="1.5">
      <rect x="25" y="66" width="240" height="62" rx="31" fill="var(--wash)"/>
      <path d="M135 27v39m20 0V27M135 128v55m20 0V128M72 128v27H15M94 128v48H72M196 128v48h19M218 128v27h59"/>
      <path d="M72 128V111Q72 82 114 82T156 111V128h-21V111Q135 103 114 103T94 111V128Z" fill="url(#bridge)" class="sleeve"/>
      <path class="high-side" stroke="var(--hot)" stroke-width="4.3"/>
      <path class="low-side" stroke-dasharray="6 3" stroke-width="3"/>
    </g>
    <path d="M137 43H153L145 55Z" fill="var(--hot)"/><path d="M137 171H153L145 184Z" fill="currentColor"/>
    <path class="ice-crystal" d="M17 66v52M-5 79l44 26M-5 105l44 -26" fill="none" stroke="currentColor" stroke-width="2.1"/>`;
  function show(key) {
    const heat=key==='heat';
    choose(panel,key);
    value('reverse-note',notes[key]);
    one('.sleeve',valve).setAttribute('transform',heat?'translate(0)':'translate(62)');
    const a=heat?207:83,b=heat?83:207;
    one('.high-side',valve).setAttribute('d',`M145 27V70Q145 72 ${a} 83Q${a} 83 ${a} 113V164H${heat?235:55}`);
    one('.low-side',valve).setAttribute('d',`M${heat?55:235} 164H${b}V117Q${b} 92 ${(b+145)/2} 92T145 117V181`);
    one('.ice-crystal',valve).style.visibility=key==='ice'?'visible':'hidden';
    if(!reduced()&&valve.animate)valve.animate([{opacity:.55},{opacity:1}],{duration:185});
  }
  for(const btn of all('button',panel))btn.onclick=()=>show(btn.dataset.choice);
  show('heat');
}

function photographs(root) {
  const cache={};
  let active;
  const labels=['Lamellen und Rohrbögen am Verdampfer','Kompressor und Kupferleitungen','Plattenpaket des Verflüssigers','Nadelventil mit elektrischer Spule'];
  return station=>{
    if(active===station)return;
    active=station;
    const name=['zoom-evap','c-macro','zoom-exchanger','zoom-expansion'][station-1];
    if(!cache[name]){
      const img=new Image();
      img.src=url('images/'+name+'.webp');img.alt=labels[station-1];
      cache[name]=img;
    }
    const img=cache[name];
    img.decode().then(()=>{
      if(active!==station)return;
      root.replaceChildren(img);
      if(!reduced()&&img.animate)img.animate([{opacity:.5},{opacity:1}],{duration:185});
    }).catch(()=>{});
  };
}

export async function cycle(page,viewer) {
  const section=box('funktion'),short=box('short-play'),controls=one('.station-nav'),play=box('play'),bar=box('scrub');
  const air=box('air'),flows=one('.flow-control'),level=one('.level'),modes=one('.subviews');
  const articles=all('[data-station]'),now=one('.time'),fields=all('[data-state]');
  const views={diagram:box('sketch'),route:one('.route-shot'),photo:one('.editorial-plate'),thermal:one('.thermal-display')};
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const query=new URLSearchParams(location.search);
  let reading=select(query.get('reading'),['basic','pro'],pressed(level));
  let preferred=select(query.get('shot'),Object.keys(views).filter(k=>!!views[k]),null);
  const preset=select(Number(query.get('station')),[1,2,3,4],1);
  let station=preset,t=1,playing=false,previous=0,frame,clock=0,duration,start,limit,mode,row,summary;
  let active,visible=true,ready=false,seen=false;
  const onScreen=one('.shot');
  reversal();
  let table;
  try{table=await read('data/r290.json')}
  catch{
    value('passage','Das Modell konnte nicht geladen werden. Die Erklärung bleibt verfügbar.');
    one('.cycle-controls').hidden=true;short.hidden=true;level.hidden=true;modes.hidden=true;
    for(const a of articles)a.hidden=false;
    section.dataset.reading='basic';one('.station-art').hidden=true;
    return;
  }
  // Let the browser paint between network parsing and mounting each illustration.
  const resume=()=>globalThis.scheduler?.yield?.()??new Promise(done=>setTimeout(done,0));
  await resume();
  const ph=box('ph'),graph=drawPH(ph,table);
  const sizeLabels=()=>{
    const w=Math.min(ph.clientWidth,ph.clientHeight*600/355);
    if(w>0){
      const size=Math.max(16,Math.min(26.5,11.3*600/w));
      ph.style.setProperty('--ticks',size+'px');
      ph.style.setProperty('--dots',Math.max(size,17)+'px');
      ph.classList.toggle('condensed',w<405);
      ph.classList.toggle('narrow',w<330);
    }
  };
  new ResizeObserver(sizeLabels).observe(ph);
  sizeLabels();
  await resume();
  const sketch=diagrams(views.diagram),photo=photographs(views.photo);
  const thermal=views.thermal&&thermalPlate(views.thermal,page);
  const redraw=delayFrame(()=>{if(ready&&visible&&mode==='route')draw()});
  const route=plumbing(page,viewer,redraw);
  const defaults=cycleAt(table,config.model.air,config.model.flow);
  const flowRate=defaults.balance.massFlowGs;
  const stage=(name,selected)=>{
    for(const el of all('[data-number='+name+']'))set(el,num(selected,2));
  };
  let flow=select(Number(query.get('flow')),table.flows,config.model.flow);
  air.value=query.has('air')?select(Number(query.get('air')),table.temperatures,config.model.air):config.model.air;
  function changeState(){
    row=cycleAt(table,Number(air.value),flow);
    const {balance,cop}=row;
    value('air-value',temp(row.air,0));
    air.setAttribute('aria-valuetext',temp(row.air,0));
    progress(air);choose(flows,flow);
    stage('heating',balance.heatingKW);stage('ambient',balance.ambientKW);
    value('cop-value',num(cop,2));
    one('.energy-line').style.setProperty('--from-wall',100/cop+'%');
    const a=balance.air;
    value('air-equation',`Bei ${unit(balance.powerKW,'kW')} Antriebsleistung und ${unit(table.parameters.airVolumeM3h,'m³/h')} Luft nimmt das Kältemittel ${unit(balance.ambientKW,'kW',2)} auf. Bei einer Luftdichte von ${unit(a.rhoKgM3,'kg/m³',3)} und einer Wärmekapazität von ${unit(a.cpJkgK,'J/(kg·K)',1)} kühlt die Luft um ${unit(a.dropK,'K',2)} ab.`);
    active=undefined;
    draw();
  }
  function announce() {
    clearTimeout(summary);
    summary=setTimeout(()=>{
      const name=stations[station-1],s=row.states[station-1];
      const details=reading==='pro'?`, ${unit(s.p,'bar',2)}, ${unit(s.h,'Kilojoule pro Kilogramm',1)}, ${s.phase}`:'';
      value('station-announcement',`${name}. Am Auslass ${temp(s.T)}${details}. COP ${num(row.cop,2)}.`);
    },170);
  }
  function displayMode() {
    return preferred||(page.edition==='C'?'photo':page.edition==='A'&&station===2?'thermal':'diagram');
  }
  function switchView(){
    const next=displayMode();
    if(mode===next)return;
    mode=next;
    for(const [key,element] of Object.entries(views))if(element)element.hidden=key!==mode;
    choose(modes,mode);
    if(mode!=='route')route.hide();
    section.dataset.view=mode;
  }
  function describe() {
    active=station;
    choose(controls,station);
    for(const [i,el] of articles.entries())el.hidden=i+1!==station;
    const s=row.states[station-1],inlet=row.states[(station+2)%4];
    value('t-in',temp(inlet.T));value('t-out',temp(s.T));
    const leaving=temp(row.air-row.balance.air.dropK);
    const notes=[
      `Die Luft kühlt von ${temp(row.air,0)} auf ${leaving} ab.`,
      'Der Strom für den Antrieb wird als Wärme mitgenutzt.',
      `Das Heizwasser erwärmt sich von ${temp(row.returnC,0)} auf ${temp(row.flow,0)}.`,
      `Am Austritt ist das Gemisch kälter als die Außenluft mit ${temp(row.air,0)}.`
    ];
    const extra=[
      'Verdampfung bei '+temp(row.evap)+'.',
      'Rollkolben und Trennschieber · Funktionsschema.',
      'Verflüssigung bei '+temp(row.cond)+'.',
      'Dampfanteil am Austritt · '+unit(s.x*100,'%',1)+' der Masse.'
    ];
    value('passage',notes[station-1]+(reading==='pro'?' '+extra[station-1]:''));
    switchView();
  }
  function draw(){
    if(active!==station)describe();
    const s=graph(row,station,t);
    set(now,t<=0?'Einlass':t>=1?'Auslass':'im Prozess');
    value('cycle-temperature',temp(s.T));
    set(fields[0],unit(s.p,'bar',2));set(fields[1],unit(s.h,'kJ/kg',1));set(fields[2],s.phase);
    const position=station-1+t;
    bar.value=Math.round(position*1000);
    bar.setAttribute('aria-valuetext',stations[station-1]+' · '+num(t*100)+' Prozent · '+temp(s.T));
    progress(bar);
    if(mode==='diagram')sketch(row,station,t,s,clock);
    if(mode==='thermal')thermal(row,station,t);
    if(mode==='photo')photo(station);
    if(mode==='route'&&visible&&!document.hidden)route.show(row,station,t,s,clock);
    section.dataset.position=position.toFixed(5);
  }
  function updateButton() {
    play.classList.toggle('playing',playing);
    short.classList.toggle('playing',playing);
    set(one('span',short),playing?'Pause':t>0&&t<1?'Weiter':'Start');
    set(one('span',play),playing?'Pause':t>0&&t<1?'Fortsetzen':'Abspielen');
  }
  function stop(){
    cancelAnimationFrame(frame);playing=false;previous=0;updateButton();
  }
  function seek(x) {
    const position=clamp(x,0,4);
    station=Math.min(4,Math.max(1,Math.ceil(position)));
    t=clamp(position-station+1);
    clock=position*row.balance.massFlowGs/flowRate;
    draw();
  }
  function run(now){
    if(!playing)return;
    if(document.hidden||one('dialog[open]')||(!visible&&seen))return stop();
    const ms=previous?clamp(now-previous,0,80):0;
    previous=now;
    const step=ms/duration;
    clock+=step*row.balance.massFlowGs/flowRate;
    start=Math.min(limit,start+step);
    const portion=start>4&&limit>4?start-4:start;
    station=clamp(Math.ceil(portion),1,4);
    t=clamp(portion-(station-1));
    draw();
    if(start>=limit){stop();announce();return}
    frame=requestAnimationFrame(run);
  }
  function revealShot(){
    const rect=onScreen.getBoundingClientRect();
    const top=one('#head').offsetHeight;
    if(rect.bottom<=top||rect.top>=innerHeight||
       (innerWidth<=720&&(rect.top<top||rect.bottom>innerHeight))){
      onScreen.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    // A keyboard jump can cross the viewport twice before Observer delivers its batch.
    const current=onScreen.getBoundingClientRect();
    visible=current.bottom>0&&current.top<innerHeight;
  }
  function playRange(single=false) {
    stop();
    if(mode==='photo'){preferred='diagram';switchView()}
    if(!single)revealShot();
    playing=true;
    if(t>=1)t=0;
    start=station-1+t;
    limit=single?station:station+3;
    duration=single?config.motion.stationMs*.52:config.motion.stationMs;
    previous=0;
    updateButton();
    draw();
    frame=requestAnimationFrame(run);
  }
  function go(number) {
    stop();station=(number+3)%4+1;t=1;
    draw();
    revealShot();
    if(!reduced()&&visible&&mode!=='photo')playRange(true);
    else announce();
  }
  function setLevel(key) {
    reading=key;
    section.dataset.reading=key;
    choose(level,key);
    active=undefined;
    draw();
  }
  for(const b of all('button',level))b.onclick=()=>{setLevel(b.dataset.choice);announce()};
  for(const b of all('button',modes))b.onclick=()=>{
    preferred=b.dataset.choice;
    if(preferred==='photo')stop();
    switchView();draw();
  };
  for(const b of all('button',flows))b.onclick=()=>{flow=Number(b.dataset.choice);changeState();announce()};
  air.oninput=()=>{changeState();announce()};
  bar.oninput=()=>{stop();seek(Number(bar.value)/1000);updateButton()};
  bar.onchange=announce;
  play.onclick=short.onclick=()=>playing?stop():playRange();
  box('prev-process').onclick=()=>go(station-1);
  box('next-process').onclick=()=>go(station+1);
  const buttons=all('button',controls);
  buttons.forEach((b,i)=>{b.onclick=()=>go(i+1)});
  controls.onkeydown=e=>{
    const i=buttons.indexOf(e.target);
    const index={ArrowLeft:(i+3)%4,ArrowRight:(i+1)%4,Home:0,End:3}[e.key];
    if(index==null||e.ctrlKey||e.altKey)return;
    e.preventDefault();buttons[index].focus({preventScroll:true});go(index+1);
  };
  viewer.onChange(redraw);
  new ResizeObserver(redraw).observe(onScreen);
  media.addEventListener('change',()=>{stop();t=1;draw()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else redraw()});
  for(const dlg of all('dialog'))dlg.addEventListener('close',redraw);
  observe(onScreen,show=>{
    visible=show;
    if(show){seen=true;redraw()}
    else {stop();route.hide()}
  });
  changeState();setLevel(reading);ready=true;
  section.dataset.ready='true';
}
