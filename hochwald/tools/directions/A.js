const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*t*(t*(t*6-15)+10)};
function gauge(radius){
 const d=radius+17;
 const ticks=Array.from({length:120},(_,i)=>{
  const length=i%10===0?13:i%5===0?8:4;
  return `<path transform="rotate(${i*3})" d="M0 -${radius+4}v-${length}" opacity="${i%5===0?.85:.4}"/>`;
 }).join('');
 return `<svg class="scale" viewBox="-${d} -${d} ${d*2} ${d*2}" fill="none" stroke="var(--ink)" stroke-width="1.3">
 <circle r="${radius}" opacity=".67"/>${ticks}
 <path d="M-${radius+2} 0h8M${radius+2} 0h-8M0 -${radius+2}v8M0 ${radius+2}v-8" stroke="var(--hot)" stroke-width="3"/></svg>`;
}
function glass(ctx,name,x,y,r,mag,rect){
 const [a,b,w,h]=rect;
 const html=`<div class="scope" style="width:${r*2}px;height:${r*2}px;left:${x-r}px;top:${y-r}px">
 <div class="aperture">${ctx.picture(name,r-(x-a)*mag,r-(y-b)*mag,w*mag,h*mag,'infrared')}</div>
 ${gauge(r)}</div>`;
 const move=(u,v,scale=1)=>{
   const el=ctx.root.querySelector('.scope');
   el.style.transform=`translate(${u-x}px,${v-y}px)`;
   el.querySelector('.aperture').style.clipPath=`circle(${r*scale}px at center)`;
   el.querySelector('img').style.transform=`translate(${(x-u)*mag}px,${(y-v)*mag}px)`;
   el.querySelector('.scale').style.transform=`scale(${scale})`;
   el.style.visibility=scale>.001?'visible':'hidden';
 };
 return {html,move,project:([u,v])=>[x+(a+u*w/rect[4]-x)*mag,y+(b+v*h/rect[5]-y)*mag]};
}

function pin(ctx,point,knee,end,label,value,side='start',name=''){
 const [x,y]=point,[tx,ty]=end;
 const line=`<polyline points="${[point,knee,end].map(p=>p.join(',')).join(' ')}" stroke="var(--ink)" opacity=".86" stroke-width="1.35"/>
 <circle cx="${x}" cy="${y}" r="11" fill="var(--base)" fill-opacity=".72" stroke="var(--ink)" stroke-width="1.5"/>
 <circle cx="${x}" cy="${y}" r="4.3" fill="var(--hot)"/>`;
 return `<div class="tagline fill ${name}">${ctx.svg(line)}
 ${ctx.block('pin '+side,tx,ty-(value?97:37),`<small>${label}</small>${value?'<b>'+value+'</b>':''}`)}</div>`;
}

function heading(label){
 return `<div class="badge mono flex"><span class="code-dot"></span>${label}</div>`;
}
async function hero(ctx){
 const {root,header,block,picture,reference,tap,n,s2,anchors,query}=ctx;
 const at=await anchors('a-heat');
 const x=1518,y=550,r=221;
 const lens=glass(ctx,'a-heat',x,y,r,1.42,[0,0,1920,1080,1920,1080]);
 const point=lens.project(at.hot);
 const coldPoint=[1140+(at.coil[0]-1140)*1.42,518+(at.coil[1]-518)*1.42];
 root.innerHTML=picture('a-hero')+`<div class="grade fill"></div>`+header()+
  block('hero-title',76,197,'Wärme<br>sichtbar<br>machen<em>.</em>',730,'h1')+
  block('intro',83,654,'Wir planen und installieren Wärmepumpen.<br>Entdecken Sie, wie aus Luft Heizwärme wird.')+
  block('action',83,784,tap('Gerät öffnen'))+lens.html+
  pin(ctx,point,[1618,287],[1698,287],'Heißgas · R290',n(s2.T)+' °C','end','hot-pin')+
  (query.has('movie')?pin(ctx,coldPoint,[1038,287],[946,287],'Verdampfung · R290',n(ctx.s4.T)+' °C','start','cold-pin'):'')+
  `<div class="foot spread rules">
   <div><span class="subdued">Referenzgerät</span> &nbsp; ${reference}</div>
   <div class="legend flex"><span class="subdued">${ctx.tableLabel||'Modell, keine Messung'}</span>
   <div class="flex range mono">0 °C <span class="spectrum"></span>60 °C</div>
   <div class="flex thermal-switch"><i></i> Wärmebild</div></div>
  </div>`;
 if(!query.has('movie'))return;
 const cold=root.querySelector('.cold-pin'),hot=root.querySelector('.hot-pin');
 return t=>{
   const f=ease((t-1.92)/1.95);
   lens.move(1140+(x-1140)*f,518+(y-518)*f-54*Math.sin(f*Math.PI),ease((t-.18)/.78));
   cold.style.opacity=ease((t-.74)/.26)*(1-ease((t-1.65)/.27));
   hot.style.opacity=ease((t-3.83)/.28);
   root.querySelector('.thermal-switch i').style.setProperty('--slide',(ease((t-.06)/.3)-1)*22+'px');
 };
}

async function spread(ctx){
 const {root,header,block,picture,anchors,arrow,tap}=ctx;
 const ax=await anchors('a-spread');
 const px=442,py=75,scale=.713;
 const loc=g=>[ax['apart-'+g][0]*scale+px,ax['apart-'+g][1]*scale+py];
 root.innerHTML=`<div class="pack-glow fill"></div>`+header('Technik')+
   picture('a-spread',px,py,1920*scale,1190*scale)+
   block('',81,212,heading('01 &nbsp; / &nbsp; Die Zerlegung'))+
   block('spread-title',76,283,'Unter der<br>Hülle<em>.</em>',530,'h2')+
   block('intro',82,547,'16 Schrauben halten die fünf<br>Teile der Verkleidung. Dahinter<br>liegen Luftweg, Kältekreis und<br>Steuerung.')+
   block('action',82,756,tap('Bauteile erkunden','ne'))+
   pin(ctx,loc('grille'),[610,485],[524,485],'Luftaustrittsgitter','','start')+
   pin(ctx,loc('fan'),[1040,773],[1152,773],'Ventilator','','end')+
   pin(ctx,loc('lid'),[1080,168],[903,168],'Verkleidungsdeckel','','start')+
   pin(ctx,loc('inverter'),[1572,229],[1799,229],'Baugruppe INVERTER','','end')+
   pin(ctx,loc('compressor'),[1410,865],[1615,865],'Kompressor','','end')+
   `<div class="steps flex">
     <div class="step-action flex">${arrow('left')} Zurück</div>
     <div class="timeline flex">${['Deckel','Rechte Seite','Front','Gitter','Linke Seite','Innenleben'].map((a,i)=>`<div class="${i===5?'current':''}"><span class="mono">0${i+1}</span> ${a}</div>`).join('')}</div>
     <div class="step-action flex">Zum Kältekreis ${arrow()}</div>
    </div>`;
}
async function cycle(ctx){
 const {root,header,block,picture,chart,n,row,s2,anchors,arrow,stations,query}=ctx;
 const at=await anchors('a-pack');
 const scale=.684,px=476,py=116,w=1160*scale,h=1200*scale;
 const x=px+at.hot[0]*scale,y=py+at.hot[1]*scale+53;
 const lens=glass(ctx,'a-pack-heat',x,y,194,1.28,[px,py,w,h,1160,1200]);
 root.innerHTML=`<div class="cycle-glow fill"></div>`+header('Funktion')+
  picture('a-pack',px,py,w,h)+lens.html+
  block('',81,182,heading('02 &nbsp; / &nbsp; Der Kältekreis'))+
  block('cycle-title',76,250,'Verdichten<em>.</em>',650,'h2')+
  block('intro',82,386,'Der Kompressor presst das Gas<br>zusammen. Druck und Temperatur<br>steigen. Dafür braucht er Strom.')+
  block('power',82,590,`<div class="caps">Heißgas &nbsp; / &nbsp; R290</div><div class="temperature"><span id="temp">${n(s2.T)}</span><span class="deg"> °C</span></div>
  <div class="data-row flex"><b id="pressure">${n(s2.p,2)} bar</b><i></i><b id="enthalpy">${n(s2.h)} kJ/kg</b><i></i>Gas</div>`)+
  block('science',1161,192,`<div class="spread">
     <b class="reading">Einfach erklärt</b><b class="reading current">Fachansicht</b>
     <span class="mono">R290</span></div>
    ${chart()}
    <div class="conditions spread rules"><div>Außenluft <b>${row.air} °C</b></div><div>Vorlauf <b>${row.flow} °C</b></div><div>COP <b>${n(row.cop,2)}</b></div></div>
    <div class="balance spread"><span>1 kWh Strom</span> + <span>${n(row.cop-1,2)} kWh Umweltwärme</span> = <strong>${n(row.cop,2)} kWh Heizwärme</strong></div>
    <div class="subdued">Modell, keine Messung &nbsp; · &nbsp; CoolProp 8.1.0</div>`,675)+
  `<div class="process flex">${arrow('left')}${stations.map((s,i)=>`<div class="${i===1?'current':''}"><span class="mono">0${i+1}</span> ${s}</div>`).join('')}${arrow()}</div>`;
 if(!query.has('movie'))return;
 root.querySelector('.power .caps').innerHTML='R290 &nbsp; / &nbsp; im Kompressor';
 return t=>{
   const f=ease((t-.15)/3.76);
   const v=ctx.draw(2,f);
   root.querySelector('#temp').textContent=n(v.T);
   root.querySelector('#pressure').textContent=n(v.p,2)+' bar';
   root.querySelector('#enthalpy').textContent=n(v.h)+' kJ/kg';
   lens.move(x-62+62*f,y+284*(1-f),.57+.43*f);
 };
}
export async function create(ctx){return {hero,spread,cycle}[ctx.page](ctx)}
