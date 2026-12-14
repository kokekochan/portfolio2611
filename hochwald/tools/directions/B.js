const paper='var(--base)',ink='var(--ink)',red='var(--hot)';
const defs=`<defs>
 <marker id="dim" markerWidth="11" markerHeight="7" refX="10" refY="3.5" orient="auto-start-reverse"><path d="M0 0 L11 3.5 L0 7Z" fill="${ink}"/></marker>
 <marker id="flow" markerWidth="8" markerHeight="7" refX="7" refY="3.5" orient="auto-start-reverse"><path d="M0 0 L8 3.5 L0 7Z" fill="${red}"/></marker>
 <pattern id="section" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="rotate(45)"><path d="M0 0V10" stroke="${ink}" stroke-width="1.6"/></pattern>
 <pattern id="cross-section" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(-45)"><path d="M0 0V10" stroke="${ink}" stroke-width="1.6"/></pattern>
</defs>`;
const inkline=(d,weight=1,color=ink,extra='')=>`<path d="${d}" stroke="${color}" stroke-width="${weight}" ${extra}/>`;
const centerline=(d)=>inkline(d,1.15,red,'stroke-dasharray="27 5 4 5"');
const dimline=(d)=>inkline(d,1.25,ink,'marker-start="url(#dim)" marker-end="url(#dim)"');
const text=(x,y,label,size=20,color=ink,align='middle',angle=0)=>`<text x="${x}" y="${y}" fill="${color}" text-anchor="${align}" transform="rotate(${angle} ${x} ${y})" ${color===red?'paint-order="stroke fill" stroke="var(--base)" stroke-width="4"':''} font-family="Code" font-size="${size}" font-weight="530">${label}</text>`;
const circle=(x,y,r,fill=paper,weight=1.6,color=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${color}" stroke-width="${weight}"/>`;
const tick=(x,y)=>inkline(`M${x-8} ${y}h16m-8 -8v16`,1.7);
function horizontal(x1,x2,y,witness,label){
 const dir=y<witness?-1:1;
 return inkline(`M${x1} ${witness+4*dir}V${y+9*dir}M${x2} ${witness+4*dir}V${y+9*dir}`,.95)+
  dimline(`M${x1} ${y}H${x2}`)+text((x1+x2)/2,y-9,label);
}
const vertical=(y1,y2,x,witness,label)=>inkline(`M${witness-4} ${y1}H${x-10}M${witness-4} ${y2}H${x-10}`,.95)+
 dimline(`M${x} ${y1}V${y2}`)+text(x-11,(y1+y2)/2,label,20,ink,'middle',-90);
const hatch=(x,y,w)=>`<path d="M${x} ${y}h${w}v13h-${w}Z" fill="url(#section)"/>`+inkline(`M${x} ${y}h${w}`,2.1);
const title=(label,main)=>`<div class="title-cell"><small>${label}</small><b>${main}</b></div>`;
function frame(ctx,titleText,description,number){
 const {reference,header,arrow,page}=ctx;
 const h=page==='spread'||page==='film'?'Technik':page==='cycle'?'Funktion':'';
 return `<div class="sheet"><div class="graph"></div></div>`+header(h)+
 `<div class="drawing-title">
  ${title(number==='03'?'Arbeitsmittel':'Referenzgerät',number==='03'?'R290 (Propan)':reference)}
  ${title('Darstellung',titleText)}
  ${title(number==='03'?'Betriebspunkt':'Ansicht',description)}
  ${title('Blatt','<em>'+number+'</em> / 03')}
  <div class="page-arrow">${arrow()}</div>
 </div>`+ctx.svg(tick(56,122)+tick(1306,122)+tick(56,920)+tick(1306,920));
}
function label(t){return `<div class="issue mono flex"><span></span>${t}</div>`}
function launch(ctx,t){return `<div class="red-button flex">${t} ${ctx.arrow('right',1.8)}</div>`}

function elevation(ctx){
 const {picture,svg}=ctx;
 const a=.596,x=188,y=231,bottom=y+965*a,right=x+1100*a;
 const mid=x+346*a,cz=bottom-505*a;
 const side=956,rear=side+450*a;
 const f=picture('b-front',x-30*a,y-32.5*a,1160*a,1030*a,'linework');
 const s=picture('b-side',side-82.5*a,y-32.5*a,615*a,1030*a,'linework');
 let tags=horizontal(x,right,182,y,'1.100')+vertical(y,bottom,122,x,'965')+horizontal(side,rear,182,y,'450');
 tags+=hatch(x-15,bottom,1100*a+30)+hatch(side-26,bottom,450*a+52);
 tags+=horizontal(x,x+180*a,870,bottom+11,'180')+horizontal(x+180*a,right-180*a,870,bottom+11,'740')+horizontal(right-180*a,right,870,bottom+11,'180');
 tags+=horizontal(side-13.5*a,rear+13.5*a,870,bottom+11,'477');
 tags+=centerline(`M${mid-194} ${cz}h388M${mid} ${cz-195}v390`)+circle(mid,cz,5,'none',1.2,red);
 tags+=centerline(`M${(side+rear)/2} ${y-18}V${bottom-7}`);
 return f+s+svg(defs+tags);
}

function hero(ctx){
 const {root,block}=ctx;
 root.innerHTML=frame(ctx,'Maßzeichnung in mm','Vorne und rechts','01')+
  elevation(ctx)+
  block('manifest',1365,244,`${label('LUFT / WASSER')}
   <h1>Wärme<br>im Detail<em>.</em></h1>
   <p>Wir planen und installieren Wärmepumpen. Sehen Sie, wie die einzelnen Teile zusammenarbeiten.</p>
   ${launch(ctx,'Gerät öffnen')}`,483);
}
const names=[
 ['lid','Verkleidungsdeckel'],['grille','Luftaustrittsgitter'],['fan','Ventilator'],
 ['inverter','Baugruppe INVERTER'],['compressor','Kompressor'],['right','Rechte Seitenverkleidung']
];
async function spread(ctx){
 const {root,anchors,block,svg,picture}=ctx;
 const ax=await anchors('b-spread');
 const px=49,py=137,f=.718;
 let leaders='';
 const labels=[[475,195],[149,419],[626,758],[1043,225],[1051,805],[1258,745]];
 const items=names.map(([key,name],i)=>{
    const [ox,oy]=ax[key];
    const x=px+ox*f,y=py+oy*f;
    const [a,b]=labels[i],c=i===2?red:ink;
    const h=b>y?b-56:b+56;
    leaders+=inkline(`M${x} ${y}L${a} ${h}V${b}`,1.7,c)+circle(x,y,4.2,c,1,c);
    leaders+=circle(a,b,24,i===2?red:paper,1.75,c)+text(a,b+7,'0'+(i+1),19,i===2?paper:ink);
    return `<div class="line-item flex ${i===2?'active':''}"><span class="mono">0${i+1}</span> ${name}</div>`;
 }).join('');
 root.innerHTML=frame(ctx,'Explosionszeichnung','Axonometrie','02')+
  picture('b-spread',px,py,1760*f,1040*f,'linework')+svg(defs+leaders)+
  block('indexcol',1359,168,`${label('01 / DIE ZERLEGUNG')}<h2>Ventilator<em>.</em></h2>
   <p>Er zieht Außenluft durch den Verdampfer. Seine höchste Drehzahl beträgt 620 U/min.</p>
   <div class="parts">${items}</div>
   <div class="cite mono">Anleitung 8000041775_04 · S. 9, 47</div>`,448);
}

// Transverse section of a rolling-piston compressor. The vane tip follows the
// roller. The compression pocket lies between the contact and the fixed vane.
export function section(angle=247){
 const u=angle*Math.PI/180,R=203,e=54,r=R-e;
 const cx=e*Math.sin(u),cy=-e*Math.cos(u);
 const tx=R*Math.sin(u),ty=-R*Math.cos(u);
 const tip=cy-Math.sqrt(r*r-cx*cx);
 const pocket=`M0 -${R}A${R} ${R} 0 ${angle<180?1:0} 0 ${tx} ${ty} A${r} ${r} 0 ${angle<180?1:0} 1 0 ${tip}Z`;
 let shapes=circle(0,0,254,'url(#section)',2.8)+circle(0,0,R,paper,2.8);
 shapes+=`<path d="${pocket}" fill="${red}" fill-opacity=".29" stroke="${red}" stroke-width="1.5"/>`;
 shapes+=circle(cx,cy,r,'url(#cross-section)',2.8)+circle(cx,cy,123,paper,2.1);
 shapes+=circle(cx,cy,119,'#dcdcd5',1.7)+circle(0,0,48,paper,2.1);
 shapes+=centerline('M-282 0H282 M0 -313V276')+centerline(`M${cx-79} ${cy}h158 M${cx} ${cy-79}v158`);
 shapes+=circle(0,0,4.6,red,0)+circle(cx,cy,4.6,red,0);
 shapes+=inkline(`M-17 -250V-302H17V-250`,2.7);
 shapes+=`<rect x="-13" y="-290" width="26" height="${290+tip}" rx="7" fill="${ink}"/>`;
 shapes+=`<g transform="rotate(-23)"><path d="M-13 -201V-259H13V-201" fill="${paper}" stroke="${ink}" stroke-width="2.1"/>${inkline('M0 -183V-301',3,red,'marker-end="url(#flow)"')}</g>
 <g transform="rotate(32)"><path d="M-17 -201V-260H17V-201" fill="${paper}" stroke="${ink}" stroke-width="2.1"/>${inkline('M0 -299V-152',3,red,'marker-end="url(#flow)"')}</g>`;
 shapes+=inkline('M93 38 A100 100 0 0 1 -42 91',3,red,'marker-end="url(#flow)"');
 shapes+=circle(tx,ty,5.4,red,0);
 return shapes;
}
function cycle(ctx){
 const {root,block,svg,chart,s1,s2,n}=ctx;
 const c=`<g transform="translate(409,551)">${section()}</g>`;
 const labels=inkline('M361 579L239 734H112M414 341l95 -136h182 M490 610l167 103h90',1.4)+
   text(109,720,'Exzenter',18,ink,'start')+text(686,192,'Trennschieber',18,ink,'end')+
   text(747,696,'Rollkolben',18,ink,'end')+circle(361,579,4,ink,0)+circle(490,610,4,ink,0);
 const desc=text(104,199,'AUSLASS',17,red,'start')+text(104,231,n(s2.T)+' °C',27,ink,'start')+
   inkline('M105 250H255l34 26',1.45,red)+text(655,260,'EINLASS',17,red,'start')+text(655,291,n(s1.T)+' °C',27,ink,'start')+
   inkline('M575 303l23 13h147',1.45,red);
 root.innerHTML=frame(ctx,'Prinzip · Schnitt A–A','A7 / W35','03')+
  svg(defs+c+labels+desc)+
  block('sectcap mono',105,857,'A–A &nbsp; / &nbsp; Rollkolbenkompressor &nbsp; · &nbsp; schematisch')+
  block('results',1360,187,`${label('02 / DER KÄLTEKREIS')}<h2>Verdichten<em>.</em></h2>
   <p>Der Rollkolben läuft außermittig. Die Kammer wird kleiner und der Druck im Gas steigt.</p>
   <div class="values">
    <div><small>Druck am Austritt</small><b>${n(s2.p,2)} bar</b></div>
    <div><small>Temperatur</small><b>${n(s2.T)} °C</b></div>
    <div><small>Enthalpie</small><b>${n(s2.h)} kJ/kg</b></div>
   </div><div class="mono cite">Modell, keine Messung · CoolProp 8.1.0</div>`,455)+
  block('plot',765,308,`<div class="plotlabel mono">LOG P–H &nbsp; / &nbsp; R290</div>${chart()}
    <div class="flex data-line mono">Außenluft 7 °C &nbsp;&nbsp; Vorlauf 35 °C &nbsp;&nbsp; COP ${n(ctx.row.cop,2)}</div>`,505);
}
function film(ctx){
 const {root,block,query}=ctx,active=Number(query.get('part')||0);
 const parts=[['Verkleidungsdeckel','2'],['Rechte Seitenverkleidung','2'],
  ['Frontverkleidung','2'],['Luftaustrittsgitter','5 + 3'],
  ['Linke Seitenverkleidung','2'],['Innenleben','–']];
 const list=parts.map(([part,count],i)=>'<div class="line-item flex '+(i+1===active?'active':'')+'">'+
  '<span class="mono">0'+(i+1)+'</span>'+part+'<b class="mono">'+count+'</b></div>').join('');
 const text=label('01 / TECHNIK')+'<h2>Zerlegung<em>.</em></h2>'+
   '<p>Die Verkleidung besteht aus fünf Teilen. 16 Schrauben halten sie am Gerät.</p>'+
   '<div class="table-head spread mono"><b>Bauteil</b><b>Schrauben</b></div>'+
   '<div class="parts">'+list+'</div><div class="cite mono">Anleitung 8000041775_04 · S. 28–29</div>';
 root.innerHTML=frame(ctx,'Explosionszeichnung','Axonometrie','02')+block('indexcol',1359,168,text,448);
}
export function create(ctx){return {hero,spread,cycle,film}[ctx.page](ctx)}
