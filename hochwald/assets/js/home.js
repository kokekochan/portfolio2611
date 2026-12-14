import { one, all, choose, num, price, unit, soundAt, url, reduced } from './shared.js';
import { config } from './config.js';
import { calculate, assumptions } from './calculator.js';
import { attachDialog, progress } from './navigation.js';

const set=(id,value)=>{document.getElementById(id).textContent=value};
const db=n=>unit(n,'dB(A)',1);
const energy=x=>unit(x,'kWh');

function noise({house,windows,edition}) {
  const panel=one('.site-options'), volume=one('#volume');
  const picture=one('.residence'),signals=one('.sound-lines');
  const siteSource=id=>url('images/'+one('.scene').dataset.light+'-'+id+'.webp');
  let chosen=config.model.initialSite;
  function show() {
    const site=house.sites[chosen];
    const {db:level,r}=soundAt(house,site,Number(volume.value));
    const {source,window:target}=windows[site.id];
    const [x,y]=site.center;
    const project=p=>[1000*(p[0]/10+860)/1720,800*(696-p[1]/10)/1376];
    const [a,b]=edition==='B'?[project(site.center),project(house.window)]:
      [source,target].map(([u,v])=>[u*1000,v*800]);
    if(picture){
      const path=siteSource(site.id);
      if(picture.getAttribute('src')!==path)picture.src=path;
      picture.alt='Fiktives Holzhaus. Standort der Außeneinheit · '+site.label+'.';
    } else one('.plan-unit').setAttribute('transform',`translate(${x/10} ${y/10})`);
    one('.waves',signals).setAttribute('transform',`translate(${a.join(' ')})`);
    one('.distance',signals).setAttribute('d','M'+a.join(' ')+'L'+b.join(' '));
    for (const [name,[u,v]] of [['emitter',a],['receiver',b]]) {
      const pin=one('.'+name,signals);
      pin.setAttribute('cx',u);pin.setAttribute('cy',v);
    }
    choose(panel,chosen);
    set('reflection',site.note);
    set('noise',db(level));
    set('metres',unit(r,'m',2));
    all('[data-db]').forEach((el,i)=>{el.textContent=db(soundAt(house,house.sites[i],Number(volume.value)).db)});
    if(!reduced() && signals.animate)signals.animate([{opacity:.3},{opacity:1}],{duration:190});
  }
  if(picture&&!navigator.connection?.saveData){
    // Decode alternative placements on intent. Do not fetch them at page entry.
    let warm=false;
    const prepare=()=>{
      if(warm)return;
      warm=true;
      for(const site of house.sites)if(siteSource(site.id)!==picture.getAttribute('src')){
        const next=new Image();
        next.src=siteSource(site.id);
        next.decode().catch(()=>{});
      }
    };
    panel.addEventListener('pointerenter',prepare,{once:true});
    panel.addEventListener('focusin',prepare,{once:true});
  }
  all('button',panel).forEach((button,i)=>{button.onclick=()=>{chosen=i;show()}});
  volume.addEventListener('change',show);
  show();
}

function chart(r,year) {
  const maxY=Math.max(r.oldSeries.at(-1),r.hpSeries.at(-1));
  const top=Math.max(20000,Math.ceil(maxY/20000)*20000);
  const x=i=>84+22.4*i;
  const y=v=>249-v/top*220;
  const path=data=>data.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v).toFixed(2)).join('');
  const grid=Array.from({length:5},(_,i)=>{
    const amount=top*i/4,t=y(amount);
    return `<path d="M84 ${t}H532" stroke="currentColor" opacity=".27"/><text x="69" y="${t+6}" text-anchor="end">${num(amount/1000)} T€</text>`;
  }).join('');
  const ticks=[0,5,10,15,20].map(i=>`<text x="${x(i)}" y="286" text-anchor="middle">${i}</text>`).join('');
  const old=r.oldSeries[year],fresh=r.hpSeries[year];
  const plot=one('#years');
  plot.innerHTML=`<g fill="currentColor" font-size="21">${grid}${ticks}</g>
    <g fill="none" stroke-width="3.5">
      <path d="${path(r.oldSeries)}" stroke="currentColor" stroke-dasharray="9 6"/>
      <path d="${path(r.hpSeries)}" stroke="var(--hot)"/>
      <path d="M${x(year)} 19V250" stroke="currentColor" stroke-width="1.5"/>
    </g>
    <circle cx="${x(year)}" cy="${y(old)}" r="6" fill="currentColor"/>
    <circle cx="${x(year)}" cy="${y(fresh)}" r="6" fill="var(--hot)"/>`;
  const comparison=`Bestand ${price(old)} · Wärmepumpe ${price(fresh)}`;
  set('annual',comparison);
  set('year-value',year);
  one('#year').setAttribute('aria-valuetext','Jahr '+year+' · '+comparison);
  plot.setAttribute('aria-label','Kumulierte Kosten. Jahr '+year+'. '+comparison);
}

export function runningCosts(data) {
  const controls=one('.inputs'),presets=one('.examples'),fuelOptions=one('#fuel');
  const values=structuredClone(assumptions);
  const box=id=>document.getElementById(id);
  const entry=id=>Number(box(id).value);
  let fuel,scenario,result,timer;
  const inputDefs=[
    ['jaz',values.jaz,1,'',1],['gas-price',values.prices.gas,100,'ct/kWh',2],
    ['oil-price',values.prices.oil,1,'€/l',2],['tariff',values.prices.heatPump,100,'ct/kWh',1],
    ['investment',values.investment,1,'€',0]
  ];
  const display=(id,text)=>{
    set(id+'-value',text);
    box(id).setAttribute('aria-valuetext',text);
    progress(box(id));
  };
  function update(announce=true) {
    for(const [id,item,factor,suffix,digits] of inputDefs) {
      item.value=entry(id)/factor;
      display(id,suffix?unit(entry(id),suffix,digits):num(entry(id),digits));
    }
    const area=entry('area'),insulation=box('insulation').value;
    const r=result=calculate({area,insulation,fuel},values);
    const difference=Math.abs(r.yearlySaving);
    const title=r.yearlySaving<0?'Mögliche Mehrkosten pro Jahr':'Mögliche Ersparnis pro Jahr';
    const old=fuel==='oil'?'Heizöl':'Gas';
    display('area',unit(area,'m²'));
    choose(fuelOptions,fuel);
    choose(presets,scenario??-1);
    set('house-story',scenario==null?'Eigene Eingaben · fiktives Hausmodell':data.scenarios[scenario].note);
    set('saving',price(difference));
    set('saving-title',title);
    set('monthly','Im Schnitt '+price(difference/12)+' im Monat');
    set('before-fuel',old);
    set('before-price',price(r.costOld));
    set('after-price',price(r.costHP));
    all('.meter i').forEach((el,i)=>{el.style.width=(i?r.costHP:r.costOld)/Math.max(r.costHP,r.costOld)*100+'%'});
    set('demand',`${energy(r.heatDemand)} Wärmebedarf · ${energy(r.hpEnergy)} Strom pro Jahr`);
    set('carbon',`Direktes CO₂ pro Jahr · ${unit(r.co2HP,'kg')} mit Wärmepumpe, ${unit(r.co2Old,'kg')} mit ${old}.`);
    set('equation',`${unit(area,'m²')} × ${unit(values.demand[insulation].value,'kWh/m²a')} = ${energy(r.heatDemand)} Wärme pro Jahr. Bei einer JAZ von ${num(values.jaz.value,1)} ergibt das ${energy(r.hpEnergy)} Strom. Bei ${old} rechnen wir mit ${energy(r.fuelEnergy)} Brennstoff.`);
    set('payback',r.breakEvenYear==null?'Kein Schnittpunkt in 20 Jahren':`Schnittpunkt im ${r.breakEvenYear}. Jahr`);
    set('cash',`Im Modell kostet die Umstellung ${price(values.investment.value)}. Für Wartung setzen wir im Bestand ${price(values.maintenance.old.value)} und bei der Wärmepumpe ${price(values.maintenance.heatPump.value)} jährlich an.`);
    chart(result,entry('year'));
    if(announce) {
      clearTimeout(timer);
      timer=setTimeout(()=>set('cost-summary',`${title} · ${price(difference)}. ${box('payback').textContent}.`),180);
    }
  }
  function preset(i,announce=true) {
    const house=data.scenarios[i];
    scenario=i;fuel=house.fuel;
    box('area').value=house.area;box('insulation').value=house.insulation;
    update(announce);
  }
  all('button',presets).forEach((btn,i)=>{btn.onclick=()=>preset(i)});
  all('button',fuelOptions).forEach(btn=>{btn.onclick=()=>{scenario=null;fuel=btn.dataset.choice;update()}});
  controls.addEventListener('input',e=>{
    if(['area','insulation'].includes(e.target.id))scenario=null;
    update();
  });
  box('reset-cost').onclick=()=>{
    for(const [id] of inputDefs)box(id).value=box(id).defaultValue;
    update();
  };
  box('year').oninput=()=>chart(result,entry('year'));
  preset(config.model.initialHouse,false);
}

function consultation() {
  const modal=one('#consultation'),open=attachDialog(modal);
  const topics=[
    ['Welche Räume werden an kalten Tagen gerade noch warm? Für die Planung vergleichen wir die vorhandenen Heizflächen mit der Heizlast jedes Raums.','faq','Fragen zur Heizung'],
    ['Wo liegen die nächsten Schlafzimmerfenster? Wir vergleichen die Abstände und hören uns die Umgebung an. Danach prüfen wir Leitungswege und Schutzbereiche.','haus','Standorte vergleichen'],
    ['Wie hoch war Ihr tatsächlicher Verbrauch? Für ein Gespräch wären die letzten Abrechnungen, die Wohnfläche und Angaben zur Dämmung hilfreich.','heizkosten','Modellrechnung öffnen']
  ];
  const group=one('.consult-topics',modal);
  const link=one('#advice-link',modal);
  function show(i){
    const [text,anchor,label]=topics[i];
    choose(group,i);set('advice-text',text);link.href='#'+anchor;link.textContent=label;
  }
  all('button',group).forEach((b,i)=>{b.onclick=()=>show(i)});
  link.onclick=()=>modal.close();
  all('[data-consult]').forEach(btn=>{btn.onclick=()=>{show(0);open()}});
}

export function install(data) {
  consultation();
  noise(data);
  runningCosts(data);
}
