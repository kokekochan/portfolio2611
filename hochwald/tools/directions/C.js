function caption(i,t){
 return `<div class="plate flex"><i>Abb. ${i}</i><span></span>${t}</div>`;
}
function chapter(no,title){return `<div class="chapter flex"><i>${no}</i> <span></span> ${title}</div>`;}
function link(ctx,text,dir='right'){
 return `<div class="plain-link flex">${text}${ctx.arrow(dir,1.3)}</div>`;
}
function hero(ctx){
 const {root,header,picture,block,reference,arrow}=ctx;
 root.innerHTML=picture('c-hero')+`<div class="veil fill"></div>`+header()+
  block('hero-title',91,224,`Wärme<br><i>aus Luft.</i>`,735,'h1')+
  block('intro',100,623,`Wir planen und installieren Wärmepumpen.<br>Hier sehen Sie, was in ihnen steckt.`)+
  block('enter',100,780,`<div class="flex"><span>${arrow('down',1.25)}</span>Ein Blick ins Innere</div>`)+
  block('hero-foot',100,982,caption('01',reference));
}
async function spread(ctx){
 const {root,header,picture,block,anchors,svg}=ctx;
 const ax=await anchors('c-spread');
 const px=16,py=150,s=.674;
 const selected=ax['apart-grille'];
 const x=px+selected[0]*s,y=py+selected[1]*s;
 root.innerHTML=header('Technik')+`<div class="hair"></div>
  <div class="illus"></div>`+
  picture('c-spread',px,py,1920*s,1190*s)+
  svg(`<path d="M${x} ${y}L125 797V870" stroke="var(--hot)" stroke-width="1.5"/>
  <circle cx="${x}" cy="${y}" r="11" fill="var(--hot)" stroke="var(--base)" stroke-width="2.5"/>`)+
  block('figure-tag',104,858,'04')+
  block('spread-foot',99,978,caption('02','Die Baugruppen der Wärmepumpe'))+
  block('chapter-no',1312,171,chapter('I','Die Zerlegung'))+
  block('ring',1312,242,`<div class="ring-photo">${picture('c-detail',-35,-6,589,331)}</div>`,513)+
  block('preview-cap',1312,561,'04 &nbsp; / &nbsp; Luftaustrittsgitter')+
  block('detail-head',1306,625,'Das <i>Gitter.</i>',537,'h2')+
  block('body-copy',1312,768,'Acht Schrauben halten das Gitter.<br>Es schützt den Ventilator und lässt<br>die Luft nach außen strömen.')+
  block('next-part',1312,944,link(ctx,'Zum Ventilator'))+
  block('plates-nav',854,982,`<div class="flex"><span></span><span></span><span></span><span class="active"></span><span></span></div>`);
}
async function cycle(ctx){
 const {root,header,picture,anchors,block,n,s1,s2,row,svg,arrow}=ctx;
 const ax=await anchors('c-macro');
 const px=-185,py=157,s=1.006;
 const x=px+ax.hot[0]*s,y=py+ax.hot[1]*s;
 root.innerHTML=header('Funktion')+`<div class="hair"></div>
  <div class="close-up">${picture('c-macro',px,0,1260*s,1080*s)}</div>`+
  svg(`<path d="M${x} ${y}v167l-69 69H215" stroke="#27170f" stroke-opacity=".6" stroke-width="3"/>
    <path d="M${x} ${y}v167l-69 69H215" stroke="var(--base)" stroke-width="1.5"/>
    <circle cx="${x}" cy="${y}" r="10.5" stroke="white" fill="var(--hot)" stroke-width="2.5"/>`)+
  block('macro-tag',211,y+253,'Heißgas')+
  block('chapter-no',1154,221,chapter('II','Der Kältekreis'))+
  block('chapter-title',1144,333,'<i>Verdichten.</i>',699,'h2')+
  block('body-copy',1155,525,'Der Kompressor presst das gasförmige<br>Kältemittel zusammen. Dabei wird es heiß.')+
  block('reading',1153,667,`<div class="flex"><div><small>Einlass</small><span>${n(s1.T)} °C</span></div>
    ${arrow('right',1.25)}<div><small>Auslass</small><span>${n(s2.T)} °C</span></div></div>
    <div class="explain">Modell, keine Messung &nbsp; · &nbsp; ${row.air} °C Außenluft, ${row.flow} °C Vorlauf</div>`)+
  block('reading-level',1154,929,`<div class="flex"><b>Einfach erklärt</b> <span>Fachansicht</span></div>`)+
  block('go',1548,921,link(ctx,'Verflüssigen'));
}
function ring(ctx){
 const {root,block}=ctx;
 root.innerHTML='<div class="studio-shadow fill"></div>'+
  block('studio-head',93,750,'Das <i>Gitter.</i>',885,'h2')+
  block('studio-foot',100,967,caption('02','Luftaustrittsgitter'));
}
export function create(ctx){return {hero,spread,cycle,ring}[ctx.page](ctx)}
