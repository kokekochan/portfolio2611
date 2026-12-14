// The drawings explain mechanisms. Their time scale and clearances are illustrative.
import { one, all, temp } from './shared.js';
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const line=(d,cls='',extra='')=>`<path d="${d}" class="${cls}" ${extra}/>`;
const circle=(x,y,r,cls='')=>`<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
const label=(x,y,text,align='start',cls='')=>`<text x="${x}" y="${y}" text-anchor="${align}" class="${cls}">${text}</text>`;
const meter=key=>`<tspan data-thermometer="${key}"></tspan>`;
const readout={
  air:r=>temp(r.air,0),leaving:r=>temp(r.air-r.balance.air.dropK),
  flow:r=>temp(r.flow,0),water:r=>temp(r.returnC,0),
  out0:r=>temp(r.states[0].T),out1:r=>temp(r.states[1].T),
  out2:r=>temp(r.states[2].T),out3:r=>temp(r.states[3].T)
};
const arrow=(d,cls='')=>line(d,'signal arrow '+cls,'marker-end="url(#stream)"');
const water=d=>line(d,'arrow','marker-end="url(#water)"');
const tick=(el,x,y)=>el.setAttribute('transform','translate('+x+' '+y+')');
const shared=`<defs>
  <pattern id="wall" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <path d="M1 0V9" stroke-width="1.5" stroke="currentColor"/></pattern>
  <pattern id="roller" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
    <path d="M1 0V8" stroke-width="1.4" stroke="currentColor"/></pattern>
  <marker id="stream" viewBox="0 0 12 10" markerWidth="7" markerHeight="6" refX="10.6" refY="5" orient="auto">
    <path d="M0 0L12 5 0 10 3 5Z" fill="var(--hot)" stroke="none"/></marker>
  <marker id="water" viewBox="0 0 12 10" markerWidth="7" markerHeight="6" refX="10.6" refY="5" orient="auto">
    <path d="M0 0L12 5 0 10 3 5Z" fill="var(--ink)" stroke="none"/></marker>
</defs>`;
function evaporation() {
  const box=`<clipPath id="window"><path d="M73 229H573V318H73Z"/></clipPath>`;
  const fins=times(15,i=>{
    const x=i*31+100;
    return line(`M${x} 212V136l8 -15v91M${x} 335v79l8 -15v-64`,'light');
  });
  const jets=times(5,i=>arrow(`M${151+i*84} 87v106`)+water(`M${151+i*84} 350v111`));
  const bubbles=times(49,i=>circle(0,0,2+(i*11)%6,'vapor'));
  const graphic=`${box}
    ${label(320,48,'Luft · '+meter('air'),'middle','hot')}
    ${label(320,508,'Luft · '+meter('leaving'),'middle')}
    ${fins}${jets}
    ${line('M47 229H599V211H47ZM47 318H599V336H47Z','hatch')}
    ${line('M74 229H572V318H74Z','wash')}
    <g clip-path="url(#window)">
      ${line('M73 250Q201 247 334 281T510 318H73Z','fluid')}
      ${bubbles}
      <path d="M74 274H574" class="axis"/>
    </g>
    ${arrow('M13 274H93') }${arrow('M544 274H625')}
    ${label(15,376,'Gemisch') }${label(622,376,'Gas','end')}
    ${line('M60 382v29h53l20 -28M566 383v31h-52l-14 -29','fine')}
    ${label(33,113,'Lamelle') }${line('M30 122v39h51l20 -2','fine')}
  `;
  return [graphic,root=>{
    const vapor=all('.vapor',root);
    return (t,s,travel)=>{
      vapor.forEach((g,i)=>{
        const x=(i*.618033989+travel*.52)%1;
        const y=(i*.277+Math.sin(11*x+i)*.093+1.12)%1;
        const size=.49+1.14*x;
        g.setAttribute('transform',`translate(${73+x*500} ${241+65*y}) scale(${size})`);
      });
    };
  }];
}

// Eccentricity e and rolling radius r add to the bore R. The vane always
// touches the roller on x=0, including the two dead centres.
export function rolling(angle) {
  const u=angle*Math.PI/180,R=161,e=43,r=R-e;
  const x=e*Math.sin(u),y=-e*Math.cos(u),tx=R*Math.sin(u),ty=-R*Math.cos(u);
  const tip=y-Math.sqrt(r*r-x*x);
  const large=angle<180?1:0;
  const pocket=`M0 -${R}A${R} ${R} 0 ${large} 0 ${tx} ${ty} A${r} ${r} 0 ${large} 1 0 ${tip}Z`;
  return {x,y,tx,ty,tip,pocket};
}

function compression() {
  const g=`
    <g transform="translate(320 290)">
      ${circle(0,0,203,'hatch')}${circle(0,0,161,'paper')}
      ${times(4,i=>`<g transform="rotate(${i*90+45})">${circle(0,-182,11,'paper') }${circle(0,-182,6,'light')}</g>`)}
      ${line('M0 0Z','pocket fluid')}
      <g class="rolling">
        ${circle(0,0,118,'counter')}${circle(0,0,94,'paper') }${circle(0,0,89,'wash')}
        ${line('M-67 0h134 M0 -67v134','axis')}${circle(0,0,4,'dot')}
      </g>
      ${circle(0,0,39,'paper')}${circle(0,0,32,'light')}
      ${line('M-235 0H235M0 -259V221','axis')}
      ${circle(0,0,4,'dot')}
      ${line('M-15 -200v-36h30v36','paper')}
      <rect x="-10" y="-227" rx="4" width="20" height="100" class="vane ink"/>
      <g transform="rotate(-23)">
        ${line('M-10 -160v-50H10v50','paper')}
        ${arrow('M0 -149V-235')}
      </g>
      <g transform="rotate(32)">
        ${line('M-14 -160v-50H14v50','paper')}
        ${arrow('M0 -236v92')}
      </g>
      ${arrow('M73 26A78 78 0 0 1 -42 65')}
      ${circle(0,0,5,'roller-contact dot')}
    </g>
    ${label(12,65,'Auslass','start','hot')}${label(12,95,meter('out1'))}
    ${line('M14 109h123l90 -34','signal light')}
    ${label(626,65,'Einlass','end','hot')}${label(626,95,meter('out0'),'end')}
    ${line('M623 109h-84l-91 -19','signal light')}
    ${label(321,26,'Trennschieber','middle') }${line('M320 35v28','fine')}
    ${label(11,491,'Exzenter')}${line('M12 506H161L305 301','fine','data-cam-line=""')}
    ${label(628,491,'Rollkolben','end')}${line('M627 506H452L455 388','fine','data-roll-line=""')}
  `;
  return [g,root=>{
    const roll=one('.rolling',root),vane=one('.vane',root),pocket=one('.pocket',root);
    const contact=one('.roller-contact',root),leader=one('[data-roll-line]',root),eccentric=one('[data-cam-line]',root);
    return t=>{
      const angle=(247+720*t)%360;
      const {x,y,tx,ty,tip,pocket:d}=rolling(angle||.001);
      tick(roll,x,y);tick(contact,tx,ty);
      pocket.setAttribute('d',d);
      vane.setAttribute('height',227+tip);
      eccentric.setAttribute('d',`M12 506H161L${320+x-35} ${290+y+36}`);
      leader.setAttribute('d',`M627 506H452L${320+x+78} ${290+y+73}`);
    };
  }];
}

function condensation() {
  const stack=times(9,i=>{
    const x=129+48*i;
    const refrigerant=i%2===0;
    const port=refrigerant?'M'+x+' 128V420':'M'+x+' 420V128';
    const chevrons=times(13,k=>line(`M${x-19} ${132+22*k}l19 ${refrigerant?9:-9}l19 ${refrigerant?-9:9}`,'fine ghost'));
    return `<g>${line(`M${x-19} 113h38v317h-38Z`,refrigerant?'wash':'paper')}
      ${chevrons}
      ${refrigerant?arrow(port):water(port)}
      ${line(port,(refrigerant?'signal ':'')+'stream','data-dir="'+(refrigerant?1:-1)+'"')}</g>`;
  });
  const g=`
    ${label(20,36,'Dampf','start','hot')}${label(20,68,meter('out1'))}
    ${label(622,36,'Vorlauf','end')}${label(622,68,meter('flow'),'end')}
    ${label(20,499,'Flüssigkeit','start','hot')}${label(20,531,meter('out2'))}
    ${label(622,499,'Rücklauf','end')}${label(622,531,meter('water'),'end')}
    ${line('M76 104H97V437H76ZM546 104H567V437H546Z','hatch')}
    ${stack}
    ${line('M128 112V88H514V112M128 430V451H514V430','signal')}
    ${line('M176 111V71H466V111M176 430V469H466V430','light')}
    ${times(5,i=>line(`M${129+96*i} 88v22M${129+96*i} 430v21`,'signal'))}
    ${times(4,i=>line(`M${177+96*i} 72v38M${177+96*i} 430v39`,'light'))}
    ${arrow('M11 88H87') }${line('M86 88H131','signal')}
    ${line('M128 451H88','signal')}${arrow('M88 451H11')}
    ${water('M466 71H516') }${water('M516 469H467')}
    ${times(4,i=>circle(0,0,4,'condensate dot'))}
  `;
  return [g,root=>{
    const lines=all('[data-dir]',root),drops=all('.condensate',root);
    return (t,s,travel)=>{
      lines.forEach(el=>{el.style.strokeDashoffset=-Number(el.dataset.dir)*travel*108});
      drops.forEach((d,i)=>tick(d,132+96*i,154+251*((travel*.7+i/4)%1)));
    };
  }];
}

function expansion() {
  const winding=times(6,i=>line(`M214 ${83+i*13}h71v8h-71ZM355 ${83+i*13}h71v8h-71Z`,'hatch'));
  const g=`
    ${label(320,31,'Schrittmotor','middle')}
    ${line('M191 62H449V178H191Z','paper')}${winding}
    ${line('M288 65H352V177H288Z','counter')}
    ${line('M44 226H280V201H360V258H337L329 276V311H594V381H277V311H311V276L303 258H44Z','wash')}
    ${line('M44 226H280V201H307V178H252V202H44Z','hatch')}
    ${line('M333 178H389V284H594V311H329V276L337 258H360V201H333Z','counter')}
    ${line('M44 258H303L311 276V311H277V381H594V406H251V284H44Z','hatch')}
    ${line('M280 205H360M277 312H309M331 311H365','fine ghost')}
    <g class="needle">
      ${line('M308 61H332V222L320 269L308 222Z','ink')}
      ${times(6,i=>line(`M308 ${85+i*14}l24 -9`,'thread'))}
    </g>
    ${line('M320 37V427','axis')}
    ${arrow('M21 239H219')}${arrow('M412 346H610')}
    ${label(11,87,'Nadel')}${line('M13 102H106L310 192','fine')}
    ${label(16,445,'Flüssigkeit','start','hot')}${label(16,481,meter('out2'))}
    ${label(623,445,'Gemisch','end','hot')}${label(623,481,meter('out3'),'end')}
    ${times(22,()=>circle(0,0,5,'flash vapor'))}
  `;
  return [g,root=>{
    const needle=one('.needle',root),vapor=all('.flash',root);
    return(t,s,travel)=>{
      tick(needle,0,-6-4*Math.floor(t*5));
      vapor.forEach((el,i)=>{
        const u=(i*.618033+travel*.76)%1;
        const x=326+u*258,y=348+20*Math.sin(i*15+u*6);
        el.setAttribute('transform',`translate(${x} ${y}) scale(${.52+u*1.1})`);
      });
    };
  }];
}

const captions=[
  'Die Luft strömt durch Lamellen. Im aufgeschnittenen Rohr bilden sich Dampfblasen.',
  'Der Rollkolben läuft exzentrisch an der Zylinderwand. Der Trennschieber trennt Einlass und Auslass.',
  'Das Kältemittel strömt nach unten. In den benachbarten Platten fließt das Heizwasser nach oben.',
  'Die Ventilnadel hebt sich schrittweise. Nach der Engstelle bilden sich Dampfblasen.'
];
export function diagrams(root) {
  new ResizeObserver(([entry])=>{
    const w=entry.contentRect.width;
    if(w>0)root.style.setProperty('--sketch-label',Math.min(27,Math.max(22,11.3*640/w))+'px');
  }).observe(root);
  let prev,row,animate,readings;
  return (current,station,t,s,travel)=>{
    if(station!==prev){
      prev=station;row=undefined;
      const [contents,connect]=[evaporation,compression,condensation,expansion][station-1]();
      root.innerHTML=`<svg viewBox="0 0 640 540" aria-hidden="true">${shared}${contents}</svg>`;
      root.setAttribute('aria-label',captions[station-1]+' Schematische Darstellung.');
      animate=connect(root);
      readings=all('[data-thermometer]',root);
    }
    // Keep the mechanism mounted when just the temperatures change.
    if(current!==row){
      row=current;
      for(const field of readings){
        const text=readout[field.dataset.thermometer](row);
        if(field.textContent!==text)field.textContent=text;
      }
    }
    animate(t,s,travel);
  };
}
